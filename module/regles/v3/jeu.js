import { CompetenceSheetV3 } from "../../../feature/competence/regles/v3/item/competence.js";

/**
 * Le jeu de règles de la troisième édition (voir Regles pour le contrat), en cours de description : il ne fournit
 * que les fiches des types déjà décrits, qui deviennent ainsi compatibles avec la version (voir
 * Version.compatible).
 */
export const JeuV3 = {
    version: 'v3',

    fiches: {
        Item: {
            competence: CompetenceSheetV3
        }
    },

    // Compatible sans fiche propre : le groupe garde sa fiche commune
    types: { Item: ['groupe'] }
};
