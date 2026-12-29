package ca.udem.maville.modele;

import java.text.Normalizer;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/** Les quartiers connus, et comment les reconnaître dans une adresse écrite à la main. */
public final class Quartiers {
    public static final String INCONNU = "Non précisé";

    /** Mot cherché dans l'adresse, sans accents, vers le nom affiché. */
    private static final Map<String, String> MOTS = new LinkedHashMap<>();

    static {
        MOTS.put("ahuntsic", "Ahuntsic");
        MOTS.put("anjou", "Anjou");
        MOTS.put("centre-sud", "Centre-Sud");
        MOTS.put("centre-ville", "Centre-ville");
        MOTS.put("downtown", "Centre-ville");
        MOTS.put("cote-des-neiges", "Côte-des-Neiges");
        MOTS.put("griffintown", "Griffintown");
        MOTS.put("hochelaga", "Hochelaga");
        MOTS.put("lachine", "Lachine");
        MOTS.put("lasalle", "LaSalle");
        MOTS.put("mercier", "Mercier");
        MOTS.put("montreal-nord", "Montréal-Nord");
        MOTS.put("notre-dame-de-grace", "Notre-Dame-de-Grâce");
        MOTS.put("outremont", "Outremont");
        MOTS.put("parc-extension", "Parc-Extension");
        MOTS.put("plateau", "Plateau-Mont-Royal");
        MOTS.put("rosemont", "Rosemont");
        MOTS.put("saint-laurent", "Saint-Laurent");
        MOTS.put("saint-leonard", "Saint-Léonard");
        MOTS.put("saint-michel", "Saint-Michel");
        MOTS.put("verdun", "Verdun");
        MOTS.put("ville-marie", "Ville-Marie");
        MOTS.put("villeray", "Villeray");
    }

    private Quartiers() {}

    public static List<String> noms() {
        return MOTS.values().stream().distinct().toList();
    }

    /** Le quartier suit la dernière virgule. Ailleurs, le même mot est souvent un nom de rue. */
    public static String de(String adresse) {
        String fin = normaliser(adresse).replaceFirst("^.*,", "");
        Optional<String> connu = MOTS.entrySet().stream().filter(m -> fin.contains(m.getKey())).map(Map.Entry::getValue).findFirst();
        return adresse != null && adresse.contains(",") ? connu.orElse(INCONNU) : INCONNU;
    }

    /** Minuscules et sans accents, pour comparer ce que les gens écrivent. */
    public static String normaliser(Object valeur) {
        return Normalizer.normalize(Objects.toString(valeur, "").trim().toLowerCase(), Normalizer.Form.NFD)
            .replaceAll("\\p{M}", "");
    }
}
