import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class AspectSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  750,  550 ],
        ashbury:   [  850,  700 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-aspect"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/selenim/regles/v5/item/aspect.html`,
        }
    }

}