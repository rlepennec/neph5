import { Science } from "../../../../science/regles/v5/science.js";
import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class PratiqueSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  550,  500 ],
        ashbury:   [  960,  670 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-pratique"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/denier/regles/v5/item/pratique.html`,
        }
    }

    /** 
     * @override
     */
    async _prepareContext(options) {
        return {
            ...await super._prepareContext(options),
            context: {
                cercles: Science.cerclesNommes('denier')
            }
        }
    }

}