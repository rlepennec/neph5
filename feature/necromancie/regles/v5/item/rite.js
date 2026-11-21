import { Science } from "../../../../science/regles/v5/science.js";
import { Constants } from "../../../../../module/common/regles/v5/constants.js";
import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class RiteSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  750,  550 ],
        ashbury:   [  960,  670 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-rite"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/necromancie/regles/v5/item/rite.html`,
        }
    }

    /** 
     * @override
     */
    async _prepareContext(options) {
        return {
            ...await super._prepareContext(options),
            context: {
                cercles: Science.cerclesNommes('necromancie'),
                desmos: Constants.DESMOS,
            }
        }
    }

}