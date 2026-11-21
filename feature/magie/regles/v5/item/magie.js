import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class MagieSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  550,  500 ],
        ashbury:   [  850,  650 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-magie"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/magie/regles/v5/item/magie.html`,
        }
    }

}