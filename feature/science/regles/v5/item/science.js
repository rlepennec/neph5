import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class ScienceSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  550,  500 ],
        ashbury:   [  820,  620 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-science"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/science/regles/v5/item/science.html`,
        }
    }

}