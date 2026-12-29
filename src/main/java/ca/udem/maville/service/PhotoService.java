package ca.udem.maville.service;

import ca.udem.maville.api.exception.ConflictException;
import ca.udem.maville.api.exception.ResourceNotFoundException;
import ca.udem.maville.api.exception.ValidationException;
import ca.udem.maville.entity.PhotoEntity;
import ca.udem.maville.repository.PhotoRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Iterator;
import java.util.List;

/** Les photos des signalements : peu nombreuses, nettoyées à l'arrivée et effacées après quelques jours. */
@Service
@Transactional
public class PhotoService {
    public static final int JOURS_CONSERVES = 7;
    private static final int MAX_PAR_SIGNALEMENT = 3;
    private static final int MAX_PAR_JOUR = 200;
    private static final int COTE_MAX = 2048;
    private static final String ILLISIBLE = "Ce fichier n'est pas une photo lisible (JPEG ou PNG)";

    private final PhotoRepository photos;
    private final SuiviTravauxService suivi;

    public PhotoService(PhotoRepository photos, SuiviTravauxService suivi) {
        this.photos = photos;
        this.suivi = suivi;
    }

    public Long ajouter(String email, Long problemeId, byte[] fichier) {
        suivi.signalementDe(email, problemeId);
        if (photos.findIds(problemeId).size() >= MAX_PAR_SIGNALEMENT) {
            throw new ConflictException("Un signalement garde au plus " + MAX_PAR_SIGNALEMENT + " photos");
        }
        if (photos.countByDateCreationAfter(LocalDateTime.now().minusDays(1)) >= MAX_PAR_JOUR) {
            throw new ConflictException("La démo a reçu trop de photos aujourd'hui. Réessayez demain.");
        }
        return photos.save(new PhotoEntity(problemeId, nettoyer(fichier))).getId();
    }

    @Transactional(readOnly = true)
    public byte[] contenu(Long id) {
        return trouver(id).getContenu();
    }

    @Transactional(readOnly = true)
    public List<Long> de(Long problemeId) {
        return photos.findIds(problemeId);
    }

    public void supprimer(String email, Long problemeId, Long id) {
        suivi.signalementDe(email, problemeId);
        PhotoEntity photo = trouver(id);
        if (!photo.getProblemeId().equals(problemeId)) {
            throw new ResourceNotFoundException("Photo introuvable");
        }
        photos.delete(photo);
    }

    @Scheduled(fixedRateString = "PT1H")
    public void effacerLesAnciennes() {
        photos.deleteAvant(LocalDateTime.now().minusDays(JOURS_CONSERVES));
    }

    private PhotoEntity trouver(Long id) {
        return photos.findById(id).orElseThrow(() -> new ResourceNotFoundException("Photo introuvable"));
    }

    /** Redessine l'image : ce qui n'est pas une image échoue ici, et la position GPS cachée dans le fichier disparaît. */
    private static byte[] nettoyer(byte[] fichier) {
        try (ImageInputStream entree = ImageIO.createImageInputStream(new ByteArrayInputStream(fichier))) {
            Iterator<ImageReader> lecteurs = ImageIO.getImageReaders(entree);
            if (!lecteurs.hasNext()) throw new ValidationException(ILLISIBLE);
            ImageReader lecteur = lecteurs.next();
            try {
                lecteur.setInput(entree, true, true);
                // Les dimensions se lisent avant l'image : un petit fichier peut en annoncer une énorme.
                if (lecteur.getWidth(0) > COTE_MAX || lecteur.getHeight(0) > COTE_MAX) {
                    throw new ValidationException("La photo est trop grande (au plus " + COTE_MAX + " pixels de côté)");
                }
                return enJpeg(lecteur.read(0));
            } finally {
                lecteur.dispose();
            }
        } catch (IOException | IllegalArgumentException e) {
            throw new ValidationException(ILLISIBLE);
        }
    }

    private static byte[] enJpeg(BufferedImage image) throws IOException {
        BufferedImage copie = new BufferedImage(image.getWidth(), image.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D dessin = copie.createGraphics();
        dessin.drawImage(image, 0, 0, null);
        dessin.dispose();
        ByteArrayOutputStream sortie = new ByteArrayOutputStream();
        ImageIO.write(copie, "jpg", sortie);
        return sortie.toByteArray();
    }
}
