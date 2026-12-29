package ca.udem.maville.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Une photo JPEG jointe à un signalement. */
@Entity
@Table(name = "photos", indexes = @Index(columnList = "probleme_id"))
public class PhotoEntity {
    public static final int TAILLE_MAX = 3 * 1024 * 1024;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "probleme_id", nullable = false)
    private Long problemeId;

    @Column(nullable = false, length = TAILLE_MAX)
    private byte[] contenu;

    @Column(name = "date_creation", nullable = false)
    private LocalDateTime dateCreation = LocalDateTime.now();

    protected PhotoEntity() {}

    public PhotoEntity(Long problemeId, byte[] contenu) {
        this.problemeId = problemeId;
        this.contenu = contenu;
    }

    public Long getId() { return id; }
    public Long getProblemeId() { return problemeId; }
    public byte[] getContenu() { return contenu; }
    public void setDateCreation(LocalDateTime dateCreation) { this.dateCreation = dateCreation; }
}
