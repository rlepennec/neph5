import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";
import { OrdonnanceDataModel } from "../../../item/ordonnance.mjs";

export class OrdonnanceSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  550,  500 ],
        ashbury:   [  600,  235 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-ordonnance"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/kabbale/regles/v5/item/ordonnance.html`,
        }
    }

    /** 
     * @override
     */
    async _prepareContext(options) {
        return {
            ...await super._prepareContext(options),
            context: {
                mondes: OrdonnanceDataModel.defineSchema().versions.fields.v5.fields.monde.choices,
            }
        }
    }

}