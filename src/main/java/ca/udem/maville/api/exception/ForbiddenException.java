package ca.udem.maville.api.exception;

/** L'élément existe mais appartient à quelqu'un d'autre (403). */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}
