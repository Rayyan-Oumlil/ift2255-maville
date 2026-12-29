package ca.udem.maville.service;

import ca.udem.maville.entity.*;
import ca.udem.maville.modele.*;
import ca.udem.maville.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/** Lecture et écriture des comptes, signalements, candidatures, projets et notifications. */
@Service
@Transactional
public class DatabaseStorageService {
    private final ResidentRepository residents;
    private final PrestataireRepository prestataires;
    private final ProblemeRepository problemes;
    private final CandidatureRepository candidatures;
    private final ProjetRepository projets;
    private final NotificationRepository notifications;
    private final PasswordEncoder motsDePasse = new BCryptPasswordEncoder();

    public DatabaseStorageService(ResidentRepository residents, PrestataireRepository prestataires, ProblemeRepository problemes,
                                  CandidatureRepository candidatures, ProjetRepository projets, NotificationRepository notifications) {
        this.residents = residents;
        this.prestataires = prestataires;
        this.problemes = problemes;
        this.candidatures = candidatures;
        this.projets = projets;
        this.notifications = notifications;
    }

    public Optional<ResidentEntity> findResidentByEmail(String email) {
        return residents.findByEmail(email);
    }

    public Optional<PrestataireEntity> findPrestataireByNeq(String neq) {
        return prestataires.findByNumeroEntreprise(neq);
    }

    public boolean checkPassword(String motDePasse, String hache) {
        return hache != null && !hache.isEmpty() && motsDePasse.matches(motDePasse, hache);
    }

    public String hashPassword(String motDePasse) {
        return motsDePasse.encode(motDePasse);
    }

    public ProblemeEntity createProbleme(String lieu, TypeTravaux type, String description, ResidentEntity declarant, Priorite priorite) {
        return problemes.save(new ProblemeEntity(lieu, type, description, declarant, priorite));
    }

    public Page<ProblemeEntity> chercherProblemes(FiltreProblemes filtre, int page, int size) {
        return problemes.findAll(filtre.specification(), PageRequest.of(page, size));
    }

    public List<ProblemeEntity> findProblemesByResident(String email) {
        return problemes.findByDeclarantEmail(email);
    }

    public Optional<ProblemeEntity> findProblemeById(Long id) {
        return problemes.findById(id);
    }

    public CandidatureEntity createCandidature(PrestataireEntity prestataire, List<ProblemeEntity> vises, String description,
                                               Double cout, LocalDate debut, LocalDate fin) {
        return candidatures.save(new CandidatureEntity(prestataire, vises, description, cout, debut, fin));
    }

    public List<CandidatureEntity> findCandidaturesByPrestataire(String neq) {
        return candidatures.findByPrestataireNeq(neq);
    }

    public Page<CandidatureEntity> findAllCandidatures(int page, int size) {
        return candidatures.findEnAttenteDAbord(PageRequest.of(page, size));
    }

    public ProjetEntity createProjet(CandidatureEntity candidature, List<ProblemeEntity> vises, PrestataireEntity prestataire) {
        return projets.save(new ProjetEntity(candidature, vises, prestataire));
    }

    public List<ProjetEntity> findAllProjets() {
        return projets.findAll();
    }

    public List<ProjetEntity> findProjetsByPrestataire(String neq) {
        return projets.findByPrestataireNeq(neq);
    }

    public Optional<ProjetEntity> findProjetById(Long id) {
        return projets.findById(id);
    }

    public ProjetEntity updateProjet(ProjetEntity projet) {
        projet.setDerniereMiseAJour(LocalDateTime.now());
        return projets.save(projet);
    }

    public void notifier(String role, String destinataire, String message, String type, Long problemeId) {
        NotificationEntity notification = new NotificationEntity();
        notification.setTypeDestinataire(role);
        notification.setDestinataire(destinataire);
        notification.setMessage(message);
        notification.setTypeChangement(type);
        notification.setProblemeId(problemeId);
        notification.setDateCreation(LocalDateTime.now());
        notifications.save(notification);
    }
}
