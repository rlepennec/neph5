import { MateriaeDataModel } from "../../../item/materiae.mjs";
import { Version } from "../../../../../module/common/version.js";
import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class MateriaeSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  550,  500 ],
        ashbury:   [  700,  500 ]
    };

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/alchimie/regles/v5/item/materiae.html`,
        }
    }

    /**
     * @override
     */
    async _onRender(context, options) {
        await super._onRender(context, options);
        this.applySkin(Version.data(this.document, this.version).element);
    }

    /** 
     * @override
     */
    async _prepareContext(options) {
        return {
            ...await super._prepareContext(options),
            context: {
                elements: MateriaeDataModel.defineSchema().versions.fields.v5.fields.element.choices,
            }
        }
    }

}