import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class ChuteSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  550,  500 ],
        ashbury:   [  850,  700 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-chute"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/chute/regles/v5/item/chute.html`,
        }
    }

}