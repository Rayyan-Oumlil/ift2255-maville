package ca.udem.maville.api.exception;

/** L'état actuel des données ne permet pas l'action demandée (409). */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
