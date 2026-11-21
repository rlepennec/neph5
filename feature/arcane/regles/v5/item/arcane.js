import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class ArcaneSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  850,  700 ],
        ashbury:   [  850,  700 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-arcane"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/arcane/regles/v5/item/arcane.html`,
        }
    }

}