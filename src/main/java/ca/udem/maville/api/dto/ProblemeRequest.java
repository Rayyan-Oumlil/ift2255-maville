package ca.udem.maville.api.dto;

import jakarta.validation.constraints.Email;
import ca.udem.maville.modele.TypeTravaux;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * DTO pour la création d'un problème
 */
public class ProblemeRequest {
    @NotBlank(message = "Le lieu est requis")
    @Size(min = 3, max = 200, message = "Le lieu doit contenir de 3 à 200 caractères")
    private String lieu;
    
    @NotBlank(message = "La description est requise")
    @Size(min = 10, max = 2000, message = "La description doit contenir de 10 à 2000 caractères")
    private String description;
    
    @NotBlank(message = "Le compte résident est requis")
    @Email(message = "L'email du résident n'est pas valide")
    private String residentId;
    
    @NotNull(message = "Le type de problème est requis")
    private TypeTravaux type;

    public ProblemeRequest() {}
    
    
    public String getLieu() {
        return lieu;
    }
    
    public void setLieu(String lieu) {
        this.lieu = lieu == null ? null : lieu.strip();
    }
    
    public String getDescription() {
        return description;
    }
    
    public void setDescription(String description) {
        this.description = description == null ? null : description.strip();
    }
    
    public String getResidentId() {
        return residentId;
    }
    
    public void setResidentId(String residentId) {
        this.residentId = residentId;
    }

    public TypeTravaux getType() {
        return type;
    }

    public void setType(TypeTravaux type) {
        this.type = type;
    }
}
