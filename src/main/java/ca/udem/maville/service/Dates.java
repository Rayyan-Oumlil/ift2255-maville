package ca.udem.maville.service;

import java.time.LocalDateTime;
import java.time.ZoneId;

public final class Dates {
    private Dates() {}

    /** Heure du serveur vers un instant ISO avec fuseau : sans lui, le navigateur se trompe de jour en soirée. */
    public static String iso(LocalDateTime date) {
        return date.atZone(ZoneId.systemDefault()).toInstant().toString();
    }
}
