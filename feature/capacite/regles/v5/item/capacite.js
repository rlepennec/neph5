import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class CapaciteSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  550,  500 ],
        ashbury:   [  850,  680 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-capacite"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/capacite/regles/v5/item/capacite.html`,
        }
    }

}