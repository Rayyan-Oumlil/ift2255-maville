package ca.udem.maville.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Une étape datée dans l'histoire d'un signalement. */
@Entity
@Table(name = "evenements", indexes = @Index(columnList = "probleme_id"))
public class EvenementEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "probleme_id", nullable = false)
    private Long problemeId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(name = "date_evenement", nullable = false)
    private LocalDateTime date;

    protected EvenementEntity() {}

    public EvenementEntity(Long problemeId, String message, LocalDateTime date) {
        this.problemeId = problemeId;
        this.message = message;
        this.date = date;
    }

    public Long getId() { return id; }
    public String getMessage() { return message; }
    public LocalDateTime getDate() { return date; }
}
