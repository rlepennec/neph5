import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";

/**
 * La fiche de la compétence en v2 : la description
 * (voir CompetenceDataModel). Deux styles, classique et Ashbury, comme la fiche v5.
 */
export class CompetenceSheetV2 extends NephilimItemSheet {

    static VERSION = 'v2';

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
            template: `systems/neph5e/feature/competence/regles/v2/item/competence.html`,
        }
    }

}
