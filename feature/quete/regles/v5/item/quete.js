import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class QueteSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  550,  500 ],
        ashbury:   [  900,  750 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-quete"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/quete/regles/v5/item/quete.html`,
        }
    }

}