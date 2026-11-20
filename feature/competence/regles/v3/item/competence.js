import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

/**
 * La fiche de la compétence en v3 : la description, la caractéristique et la difficulté
 * (voir CompetenceDataModel). Deux styles, classique et Ashbury, comme la fiche v5.
 */
export class CompetenceSheetV3 extends NephilimItemSheet {

    static VERSION = 'v3';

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

}
