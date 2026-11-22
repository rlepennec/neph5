import { CompetenceSheetV2 } from "../../../feature/competence/regles/v2/item/competence.js";

/**
 * Le jeu de règles de la deuxième édition (voir Regles pour le contrat), en cours de description : il ne fournit
 * que les fiches des types déjà décrits, qui deviennent ainsi compatibles avec la version (voir
 * Version.compatible).
 */
export const JeuV2 = {
    version: 'v2',

    fiches: {
        Item: {
            competence: CompetenceSheetV2
        }
    },

    // Compatible sans fiche propre : le groupe garde sa fiche commune
    types: { Item: ['groupe'] }
};
