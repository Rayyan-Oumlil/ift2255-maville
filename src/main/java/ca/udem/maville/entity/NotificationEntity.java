package ca.udem.maville.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Entité JPA pour les notifications
 */
@Entity
@Table(name = "notifications")
public class NotificationEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(columnDefinition = "TEXT", nullable = false)
    private String message;
    
    @Column(name = "type_changement")
    private String typeChangement;
    
    @Column(name = "date_creation", nullable = false)
    private LocalDateTime dateCreation;
    
    @Column(nullable = false)
    private boolean lu = false;
    
    /** Le signalement dont parle le message, pour y mener d'un clic. */
    @Column(name = "probleme_id")
    private Long problemeId;
    
    @Column(name = "type_destinataire")
    private String typeDestinataire; // "RESIDENT", "PRESTATAIRE", "STPM"
    
    @Column(name = "destinataire")
    private String destinataire; // Email ou NEQ selon le type
    
    public NotificationEntity() {}
    
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }
    
    public String getTypeChangement() { return typeChangement; }
    public void setTypeChangement(String typeChangement) { this.typeChangement = typeChangement; }
    
    public LocalDateTime getDateCreation() { return dateCreation; }
    public void setDateCreation(LocalDateTime dateCreation) { this.dateCreation = dateCreation; }
    
    public boolean isLu() { return lu; }
    public void setLu(boolean lu) { this.lu = lu; }
    
    public Long getProblemeId() { return problemeId; }
    public void setProblemeId(Long problemeId) { this.problemeId = problemeId; }
    
    public String getTypeDestinataire() { return typeDestinataire; }
    public void setTypeDestinataire(String typeDestinataire) { this.typeDestinataire = typeDestinataire; }
    
    public String getDestinataire() { return destinataire; }
    public void setDestinataire(String destinataire) { this.destinataire = destinataire; }
}
