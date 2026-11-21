import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";
import { CompetenceDataModel } from "../../../item/competence.mjs";
import { Version } from "../../../../../module/common/version.js";

/**
 * La fiche de la compétence en eidolon : la description et l'élément
 * (voir CompetenceDataModel). Deux styles, classique et Ashbury, comme la fiche v5.
 */
export class CompetenceSheetEidolon extends NephilimItemSheet {

    static VERSION = 'eidolon';

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  550,  500 ],
        ashbury:   [  800,  470 ]
    };

    /**
     * La compétence n'est pas éditable lorsqu'elle est ouverte depuis un acteur.
     * @override
     */
    get editableFromActor() {
        return false;
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/competence/regles/eidolon/item/competence.html`,
        }
    }

    /**
     * @override
     */
    async _prepareContext(options) {
        // Les choix de l'élément, là où le schéma les déclare
        return {
            ...await super._prepareContext(options),
            context: {
                elements: CompetenceDataModel.defineSchema().versions.fields.eidolon.fields.element.choices,
            }
        }
    }

    /**
     * Le bandeau de la fenêtre est hors de .item-root : on applique le skin du Ka sur la
     * fenêtre elle-même pour qu'il en hérite les variables.
     * @override
     */
    async _onRender(context, options) {
        await super._onRender(context, options);
        this.applySkin(Version.data(this.document, this.version).element);
    }

}
