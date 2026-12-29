package ca.udem.maville.service;

import ca.udem.maville.api.exception.ResourceNotFoundException;
import ca.udem.maville.api.exception.ValidationException;
import ca.udem.maville.entity.AbonnementEntity;
import ca.udem.maville.entity.ProblemeEntity;
import ca.udem.maville.modele.Quartiers;
import ca.udem.maville.modele.TypeTravaux;
import ca.udem.maville.repository.AbonnementRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Les quartiers et types de travaux qu'un résident suit. */
@Service
@Transactional
public class AbonnementService {
    public enum Sujet {
        QUARTIER, TYPE;

        boolean connait(String valeur) {
            return this == QUARTIER ? Quartiers.noms().contains(valeur)
                : Arrays.stream(TypeTravaux.values()).anyMatch(t -> t.name().equals(valeur));
        }
    }

    private final AbonnementRepository abonnements;
    private final DatabaseStorageService stockage;

    public AbonnementService(AbonnementRepository abonnements, DatabaseStorageService stockage) {
        this.abonnements = abonnements;
        this.stockage = stockage;
    }

    @Transactional(readOnly = true)
    public List<AbonnementEntity> de(String email) {
        return abonnements.findByResidentEmailOrderById(email);
    }

    public void suivre(String email, Sujet sujet, String valeur) {
        stockage.findResidentByEmail(email).orElseThrow(() -> new ResourceNotFoundException("Compte résident introuvable"));
        if (!sujet.connait(valeur)) {
            throw new ValidationException("Ce " + (sujet == Sujet.QUARTIER ? "quartier" : "type de travaux") + " n'existe pas");
        }
        if (abonnements.findByResidentEmailAndTypeAndValeur(email, sujet.name(), valeur).isEmpty()) {
            abonnements.save(new AbonnementEntity(email, sujet.name(), valeur));
        }
    }

    public void oublier(String email, Sujet sujet, String valeur) {
        abonnements.deleteAll(abonnements.findByResidentEmailAndTypeAndValeur(email, sujet.name(), valeur));
    }

    /** Prévient une seule fois chaque personne qui suit ce quartier ou ce type, sauf le déclarant, déjà prévenu. */
    public void prevenir(ProblemeEntity probleme, String message) {
        Set<String> interesses = Stream.concat(
                abonnements.findByTypeAndValeur(Sujet.QUARTIER.name(), Quartiers.de(probleme.getLieu())).stream(),
                abonnements.findByTypeAndValeur(Sujet.TYPE.name(), probleme.getTypeProbleme().name()).stream())
            .map(AbonnementEntity::getResidentEmail)
            .filter(email -> !email.equals(probleme.getDeclarant().getEmail()))
            .collect(Collectors.toSet());
        interesses.forEach(email -> stockage.notifier("RESIDENT", email, message, "SUIVI_QUARTIER", probleme.getId()));
    }
}
