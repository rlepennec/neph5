import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class ArmureSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  680,  400 ],
        ashbury:   [  750,  800 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-armure"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/combat/regles/v5/item/armure.html`,
        }
    }

}