package ca.udem.maville.api.exception;

import ca.udem.maville.api.dto.ErrorResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Transforme chaque erreur en réponse JSON avec le bon code HTTP et un message lisible. */
@ControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger logger = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> champsInvalides(MethodArgumentNotValidException ex, WebRequest request) {
        List<FieldError> champs = ex.getBindingResult().getFieldErrors();
        Map<String, Object> details = new LinkedHashMap<>();
        champs.forEach(champ -> details.putIfAbsent(champ.getField(), champ.getDefaultMessage()));
        String message = champs.isEmpty() ? "Données invalides" : champs.get(0).getDefaultMessage();
        ErrorResponse corps = corps("VALIDATION_ERROR", message, HttpStatus.BAD_REQUEST, request);
        corps.setDetails(details);
        return ResponseEntity.badRequest().body(corps);
    }

    @ExceptionHandler(ValidationException.class)
    public ResponseEntity<ErrorResponse> validation(ValidationException ex, WebRequest request) {
        return reponse("VALIDATION_ERROR", ex.getMessage(), HttpStatus.BAD_REQUEST, request);
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ErrorResponse> illisible(Exception ex, WebRequest request) {
        logger.warn("Requête illisible: {}", ex.getMessage());
        return reponse("BAD_REQUEST", "La requête contient une valeur invalide", HttpStatus.BAD_REQUEST, request);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> tropLourd(MaxUploadSizeExceededException ex, WebRequest request) {
        return reponse("TOO_LARGE", "Le fichier est trop lourd (3 Mo au plus)", HttpStatus.CONTENT_TOO_LARGE, request);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> introuvable(ResourceNotFoundException ex, WebRequest request) {
        return reponse("NOT_FOUND", ex.getMessage(), HttpStatus.NOT_FOUND, request);
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<ErrorResponse> conflit(ConflictException ex, WebRequest request) {
        return reponse("CONFLICT", ex.getMessage(), HttpStatus.CONFLICT, request);
    }

    @ExceptionHandler(ForbiddenException.class)
    public ResponseEntity<ErrorResponse> interdit(ForbiddenException ex, WebRequest request) {
        return reponse("FORBIDDEN", ex.getMessage(), HttpStatus.FORBIDDEN, request);
    }

    @ExceptionHandler(ExternalApiException.class)
    public ResponseEntity<ErrorResponse> serviceExterne(ExternalApiException ex, WebRequest request) {
        logger.error("Service externe: {}", ex.getMessage(), ex);
        return reponse("EXTERNAL_API_ERROR", ex.getMessage(), HttpStatus.BAD_GATEWAY, request);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> autre(Exception ex, WebRequest request) {
        // Spring attache déjà le bon code à ses propres erreurs (adresse inconnue, méthode refusée...)
        if (ex instanceof org.springframework.web.ErrorResponse spring && spring.getStatusCode().is4xxClientError()) {
            return reponse("REQUEST_ERROR", "Adresse ou requête invalide", spring.getStatusCode(), request);
        }
        logger.error("Erreur non gérée: {}", ex.getMessage(), ex);
        return reponse("INTERNAL_ERROR", "Le serveur a rencontré une erreur. Réessayez plus tard.",
            HttpStatus.INTERNAL_SERVER_ERROR, request);
    }

    private ResponseEntity<ErrorResponse> reponse(String code, String message, HttpStatusCode statut, WebRequest request) {
        return ResponseEntity.status(statut).body(corps(code, message, statut, request));
    }

    private ErrorResponse corps(String code, String message, HttpStatusCode statut, WebRequest request) {
        return new ErrorResponse(code, message, statut.value(), request.getDescription(false).replace("uri=", ""));
    }
}
