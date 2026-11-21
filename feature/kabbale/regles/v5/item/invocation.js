import { Science } from "../../../../science/regles/v5/science.js";
import { InvocationDataModel } from "../../../item/invocation.mjs";
import { Version } from "../../../../../module/common/version.js";
import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

export class InvocationSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [ 1040,  730 ],
        ashbury:   [ 1220,  700 ]
    };

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/kabbale/regles/v5/item/invocation.html`,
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
                elements: InvocationDataModel.defineSchema().versions.fields.v5.fields.element.choices,
                cercles: Science.cerclesNommes('kabbale'),
                mondes: InvocationDataModel.defineSchema().versions.fields.v5.fields.monde.choices,
                sephiroth: InvocationDataModel.defineSchema().versions.fields.v5.fields.sephirah.choices
            }
        }
    }

}