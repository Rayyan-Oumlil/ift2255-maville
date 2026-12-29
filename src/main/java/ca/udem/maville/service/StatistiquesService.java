package ca.udem.maville.service;

import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.entity.ProjetEntity;
import ca.udem.maville.modele.EtapeSignalement;
import ca.udem.maville.modele.Priorite;
import ca.udem.maville.modele.Quartiers;
import ca.udem.maville.modele.StatutProjet;
import ca.udem.maville.repository.ProblemeRepository;
import ca.udem.maville.repository.ProjetRepository;
import ca.udem.maville.repository.ProjetRepository.Reputation;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Les chiffres du tableau de bord de la Ville, comptés dans les données au moment de la demande. */
@Service
@Transactional(readOnly = true)
public class StatistiquesService {
    private static final ZoneId MONTREAL = ZoneId.of("America/Toronto");

    public record Groupe(String nom, long ouverts, long termines) {}
    public record Retard(Long problemeId, String lieu, String prestataire, String dateFin, long jours) {}

    /** @param delaiMoyenJours du signalement à la fin des travaux, null tant que rien n'est terminé */
    public record Bilan(long aConfier, long urgents, long enTravaux, long termines, Double delaiMoyenJours,
                        Double noteMoyenne, long nombreAvis, List<Retard> retards, List<Groupe> parQuartier, List<Groupe> parType) {}

    private final ProblemeRepository problemes;
    private final ProjetRepository projets;

    public StatistiquesService(ProblemeRepository problemes, ProjetRepository projets) {
        this.problemes = problemes;
        this.projets = projets;
    }

    /** Par numéro d'entreprise. Une entreprise sans avis est absente. */
    public Map<Long, Reputation> reputations() {
        return projets.reputations().stream().collect(Collectors.toMap(Reputation::prestataireId, Function.identity()));
    }

    public Bilan bilan() {
        List<ProblemeEntity> tous = problemes.findAll();
        List<ProblemeEntity> ouverts = tous.stream().filter(p -> !termine(p)).toList();
        List<ProblemeEntity> aConfier = ouverts.stream().filter(p -> p.getProjets().isEmpty()).toList();
        IntSummaryStatistics notes = tous.stream().map(ProblemeEntity::getNote).filter(Objects::nonNull)
            .mapToInt(Integer::intValue).summaryStatistics();
        OptionalDouble delai = tous.stream().filter(StatistiquesService::termine).map(StatistiquesService::duree)
            .flatMap(Optional::stream).mapToLong(Long::longValue).average();
        return new Bilan(
            aConfier.size(),
            aConfier.stream().filter(p -> p.getPriorite() == Priorite.ELEVEE).count(),
            ouverts.size() - aConfier.size(),
            tous.size() - ouverts.size(),
            delai.isPresent() ? delai.getAsDouble() : null,
            notes.getCount() == 0 ? null : notes.getAverage(),
            notes.getCount(),
            retards(),
            groupes(tous, p -> Quartiers.de(p.getLieu())),
            groupes(tous, p -> p.getTypeProbleme().getDescription()));
    }

    private List<Retard> retards() {
        LocalDate aujourdhui = LocalDate.now(MONTREAL);
        return projets.findAll().stream()
            .filter(p -> p.getStatut() != StatutProjet.TERMINE && p.getStatut() != StatutProjet.ANNULE)
            .filter(p -> p.getDateFinPrevue() != null && p.getDateFinPrevue().isBefore(aujourdhui))
            .sorted(Comparator.comparing(ProjetEntity::getDateFinPrevue))
            .map(p -> new Retard(p.getProblemes().getFirst().getId(), p.getLocalisation(), p.getPrestataire().getNomEntreprise(),
                p.getDateFinPrevue().toString(), ChronoUnit.DAYS.between(p.getDateFinPrevue(), aujourdhui)))
            .toList();
    }

    /** Du groupe qui a le plus de signalements ouverts à celui qui en a le moins. */
    private static List<Groupe> groupes(List<ProblemeEntity> problemes, Function<ProblemeEntity, String> nom) {
        return problemes.stream().collect(Collectors.groupingBy(nom)).entrySet().stream()
            .map(g -> {
                long finis = g.getValue().stream().filter(StatistiquesService::termine).count();
                return new Groupe(g.getKey(), g.getValue().size() - finis, finis);
            })
            .sorted(Comparator.comparingLong(Groupe::ouverts).thenComparingLong(Groupe::termines).reversed().thenComparing(Groupe::nom))
            .toList();
    }

    private static boolean termine(ProblemeEntity probleme) {
        return EtapeSignalement.de(probleme) == EtapeSignalement.TERMINE;
    }

    private static Optional<Long> duree(ProblemeEntity probleme) {
        return probleme.getProjets().stream().map(ProjetEntity::getDateFinReelle).filter(Objects::nonNull).findFirst()
            .map(fin -> Math.max(0, ChronoUnit.DAYS.between(probleme.getDateSignalement().toLocalDate(), fin)));
    }
}
