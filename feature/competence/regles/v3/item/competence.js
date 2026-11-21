import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";
import { CompetenceDataModel } from "../../../item/competence.mjs";

/**
 * La fiche de la compétence en v3 : la description, la caractéristique et la difficulté
 * (voir CompetenceDataModel). Deux styles, classique et Ashbury, comme la fiche v5.
 */
export class CompetenceSheetV3 extends NephilimItemSheet {

    static VERSION = 'v3';

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  730,  500 ],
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
            template: `systems/neph5e/feature/competence/regles/v3/item/competence.html`,
        }
    }

    /**
     * @override
     */
    async _prepareContext(options) {
        // Les choix de la caractéristique et de la difficulté, là où le schéma les déclare
        const champs = CompetenceDataModel.defineSchema().versions.fields.v3.fields;
        return {
            ...await super._prepareContext(options),
            context: {
                caracteristiques: champs.caracteristique.choices,
                difficultes: champs.difficulte.choices
            }
        }
    }

}
