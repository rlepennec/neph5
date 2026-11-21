import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class CatalyseurSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  550,  500 ],
        ashbury:   [  700,  500 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-catalyseur"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/alchimie/regles/v5/item/catalyseur.html`,
        }
    }

}