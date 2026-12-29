package ca.udem.maville.service;

import ca.udem.maville.entity.*;
import ca.udem.maville.modele.*;
import ca.udem.maville.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static ca.udem.maville.modele.Priorite.*;
import static ca.udem.maville.modele.TypeTravaux.*;

/** Les comptes et signalements de la démo. Chaque démarrage ajoute ceux qui manquent, sans toucher aux autres. */
@Service
public class DonneesExemple {
    private static final Logger logger = LoggerFactory.getLogger(DonneesExemple.class);
    private static final String MOT_DE_PASSE = "password123";

    private record Resident(String email, String prenom, String nom, String telephone, String adresse) {}
    private record Entreprise(String neq, String nom, String contact, String telephone, String email) {}
    private record Exemple(String lieu, double latitude, double longitude, TypeTravaux type, Priorite priorite,
                           String declarant, int joursDepuis, String description, Travaux travaux) {}
    /** @param debut jours entre aujourd'hui et le début prévu, négatif dans le passé
     *  @param statut null tant que la Ville n'a pas choisi */
    private record Travaux(String neq, String plan, double cout, int debut, int fin, StatutProjet statut, Integer note, String avis) {
        static Travaux candidature(String neq, String plan, double cout, int debut, int fin) {
            return new Travaux(neq, plan, cout, debut, fin, null, null, null);
        }

        static Travaux projet(String neq, String plan, double cout, int debut, int fin, StatutProjet statut) {
            return new Travaux(neq, plan, cout, debut, fin, statut, null, null);
        }

        static Travaux termine(String neq, String plan, double cout, int debut, int fin, int note, String avis) {
            return new Travaux(neq, plan, cout, debut, fin, StatutProjet.TERMINE, note, avis);
        }
    }

    private static final List<Resident> RESIDENTS = List.of(
        new Resident("marie@test.com", "Marie", "Dupont", "514-123-4567", "123 Rue Saint-Denis, Plateau-Mont-Royal"),
        new Resident("jean@test.com", "Jean", "Martin", "514-234-5678", "456 Avenue du Parc, Villeray"),
        new Resident("sophie.tremblay@gmail.com", "Sophie", "Tremblay", "514-345-6789", "789 Boulevard Saint-Laurent, Rosemont"),
        new Resident("luc.gagnon@outlook.com", "Luc", "Gagnon", "514-456-7890", "321 Rue Sherbrooke, Ville-Marie"),
        new Resident("amelie.roy@yahoo.ca", "Amélie", "Roy", "514-567-8901", "654 Avenue Mont-Royal, Le Plateau"));

    private static final List<Entreprise> ENTREPRISES = List.of(
        new Entreprise("ABC123", "Construction ABC Inc.", "Pierre Lavoie", "514-345-6789", "contact@abc.com"),
        new Entreprise("XYZ789", "Pavage XYZ Ltée", "Isabelle Côté", "514-456-7890", "contact@xyz.com"),
        new Entreprise("MTL456", "Électricité Montréal Pro", "Marc Dubois", "514-678-9012", "info@mtlpro.ca"),
        new Entreprise("QC2024", "Plomberie Québec Expert", "Nathalie Bergeron", "514-789-0123", "service@qcexpert.com"));

    private static final List<Exemple> EXEMPLES = List.of(
        new Exemple("40 Rue Wellington, Verdun", 45.4640, -73.5670, TRAVAUX_ROUTIERS, ELEVEE, "marie@test.com", 34,
            "Chaussée affaissée devant l'arrêt d'autobus.",
            Travaux.termine("XYZ789", "Remblai, compactage et asphalte neuf.", 6200, -27, -24, 5, "Rapide et propre, merci.")),
        new Exemple("215 Rue Jean-Talon, Villeray", 45.5395, -73.6135, TRAVAUX_SIGNALISATION_ECLAIRAGE, MOYENNE, "jean@test.com", 28,
            "Feu pour piétons bloqué au rouge.",
            Travaux.termine("MTL456", "Remplacement du contrôleur et essais.", 1900, -20, -19, 4, "")),
        new Exemple("75 Rue Masson, Rosemont", 45.5440, -73.5790, ENTRETIEN_PAYSAGER, FAIBLE, "sophie.tremblay@gmail.com", 41,
            "Branche cassée au-dessus du trottoir.",
            Travaux.termine("ABC123", "Élagage et ramassage des branches.", 700, -30, -29, 4, "Bien fait, un peu long à venir.")),
        new Exemple("123 Rue Saint-Denis, Plateau-Mont-Royal", 45.5195, -73.5755, ENTRETIEN_URBAIN, ELEVEE, "marie@test.com", 9,
            "Grand nid-de-poule qui abîme les véhicules. Réparation urgente.",
            Travaux.projet("ABC123", "Réparation d'un nid-de-poule, rue Saint-Denis", 3500, -1, 7, StatutProjet.EN_COURS)),
        new Exemple("456 Avenue du Parc, Villeray", 45.5290, -73.6235, TRAVAUX_ROUTIERS, ELEVEE, "jean@test.com", 8,
            "Panneau d'arrêt manquant à une intersection achalandée. Danger.",
            Travaux.candidature("XYZ789", "Pose d'un nouveau panneau d'arrêt sur poteau renforcé, marquage inclus.", 1200, 3, 4)),
        new Exemple("789 Boulevard Saint-Laurent, Rosemont", 45.5310, -73.6080, TRAVAUX_GAZ_ELECTRICITE, ELEVEE, "sophie.tremblay@gmail.com", 7,
            "Odeur de gaz près d'un immeuble résidentiel. Intervention immédiate requise.",
            Travaux.projet("MTL456", "Réparation d'urgence d'une fuite de gaz", 5000, 1, 2, StatutProjet.APPROUVE)),
        new Exemple("321 Rue Sherbrooke, Ville-Marie", 45.5058, -73.5742, TRAVAUX_SIGNALISATION_ECLAIRAGE, MOYENNE, "luc.gagnon@outlook.com", 6,
            "Lampadaires éteints sur trois coins de rue. Visibilité faible la nuit.",
            Travaux.candidature("MTL456", "Remplacement de 15 lampadaires à DEL, garantie de 5 ans.", 8500, 10, 15)),
        new Exemple("654 Avenue Mont-Royal, Le Plateau", 45.5262, -73.5795, ENTRETIEN_PAYSAGER, MOYENNE, "amelie.roy@yahoo.ca", 5,
            "Des arbres bloquent le trottoir et les panneaux.", null),
        new Exemple("987 Rue Ontario, Hochelaga", 45.5425, -73.5440, TRAVAUX_SOUTERRAINS, MOYENNE, "marie@test.com", 4,
            "Refoulement d'égout qui inonde un sous-sol.", null),
        new Exemple("234 Avenue Papineau, Centre-Sud", 45.5235, -73.5555, TRAVAUX_TRANSPORTS_COMMUN, MOYENNE, "jean@test.com", 3,
            "Abribus endommagé, vitre fracassée.", null),
        new Exemple("567 Rue Sainte-Catherine, Downtown", 45.5035, -73.5700, ENTRETIEN_URBAIN, FAIBLE, "sophie.tremblay@gmail.com", 3,
            "Graffiti sur un mur public.", null),
        new Exemple("890 Boulevard René-Lévesque, Griffintown", 45.4965, -73.5670, CONSTRUCTION_RENOVATION, FAIBLE, "luc.gagnon@outlook.com", 2,
            "Trottoir inégal mais praticable. Petite réparation conseillée.", null),
        new Exemple("111 Rue Beaubien, Rosemont", 45.5355, -73.6035, ENTRETIEN_RESEAUX_TELECOM, FAIBLE, "amelie.roy@yahoo.ca", 1,
            "Câbles de télécommunication qui pendent bas. À fixer.", null));

    private final DatabaseStorageService stockage;
    private final ResidentRepository residents;
    private final PrestataireRepository prestataires;
    private final ProblemeRepository problemes;
    private final CandidatureRepository candidatures;
    private final ProjetRepository projets;

    public DonneesExemple(DatabaseStorageService stockage, ResidentRepository residents,
                          PrestataireRepository prestataires, ProblemeRepository problemes,
                          CandidatureRepository candidatures, ProjetRepository projets) {
        this.stockage = stockage;
        this.residents = residents;
        this.prestataires = prestataires;
        this.problemes = problemes;
        this.candidatures = candidatures;
        this.projets = projets;
    }

    static final int RANG = 1;

    @Order(RANG)
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void preparer() {
        RESIDENTS.stream().filter(r -> residents.findByEmail(r.email()).isEmpty()).forEach(this::creer);
        ENTREPRISES.stream().filter(e -> prestataires.findByNumeroEntreprise(e.neq()).isEmpty()).forEach(this::creer);
        EXEMPLES.forEach(exemple -> {
            List<ProblemeEntity> presents = problemes.findByLieu(exemple.lieu());
            if (presents.isEmpty()) creer(exemple);
            presents.stream().filter(p -> p.getLatitude() == null && p.getDescription().equals(exemple.description()))
                .forEach(p -> p.placer(exemple.latitude(), exemple.longitude()));
        });
        logger.info("Données prêtes : {} signalements, {} projets", problemes.count(), projets.count());
    }

    private void creer(Resident r) {
        ResidentEntity resident = new ResidentEntity(r.prenom(), r.nom(), r.email(), r.telephone(), r.adresse());
        resident.setPasswordHash(stockage.hashPassword(MOT_DE_PASSE));
        residents.save(resident);
    }

    private void creer(Entreprise e) {
        PrestataireEntity prestataire = new PrestataireEntity(e.neq(), e.nom(), e.contact(), e.telephone(), e.email());
        prestataire.setPasswordHash(stockage.hashPassword(MOT_DE_PASSE));
        prestataires.save(prestataire);
    }

    private void creer(Exemple exemple) {
        ProblemeEntity probleme = stockage.createProbleme(exemple.lieu(), exemple.type(), exemple.description(),
            residents.findByEmail(exemple.declarant()).orElseThrow(), exemple.priorite());
        LocalDateTime signale = LocalDateTime.now().minusDays(exemple.joursDepuis());
        probleme.setDateSignalement(signale);
        probleme.placer(exemple.latitude(), exemple.longitude());
        if (exemple.travaux() != null) creer(exemple.travaux(), probleme, signale);
    }

    private void creer(Travaux travaux, ProblemeEntity probleme, LocalDateTime signale) {
        LocalDate aujourdhui = LocalDate.now();
        PrestataireEntity prestataire = prestataires.findByNumeroEntreprise(travaux.neq()).orElseThrow();
        CandidatureEntity candidature = stockage.createCandidature(prestataire, List.of(probleme), travaux.plan(), travaux.cout(),
            aujourdhui.plusDays(travaux.debut()), aujourdhui.plusDays(travaux.fin()));
        candidature.setDateDepot(signale.plusDays(1));
        if (travaux.statut() == null) return;

        candidature.setStatut(StatutCandidature.APPROUVEE);
        ProjetEntity projet = stockage.createProjet(candidature, List.of(probleme), prestataire);
        projet.setDateCreation(signale.plusDays(2));
        projet.setStatut(travaux.statut());
        if (travaux.statut() != StatutProjet.APPROUVE) projet.setDateDebutReelle(candidature.getDateDebutPrevue());
        if (travaux.statut() == StatutProjet.TERMINE) {
            projet.setDateFinReelle(candidature.getDateFinPrevue());
            probleme.setResolu(true);
            probleme.noter(travaux.note(), travaux.avis());
        }
    }
}
