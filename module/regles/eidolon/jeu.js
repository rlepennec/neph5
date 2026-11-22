import { CompetenceSheetEidolon } from "../../../feature/competence/regles/eidolon/item/competence.js";

/**
 * Le jeu de règles de eidolon (voir Regles pour le contrat), en cours de description : il ne fournit
 * que les fiches des types déjà décrits, qui deviennent ainsi compatibles avec la version (voir
 * Version.compatible).
 */
export const JeuEidolon = {
    version: 'eidolon',

    fiches: {
        Item: {
            competence: CompetenceSheetEidolon
        }
    },

    // Compatible sans fiche propre : le groupe garde sa fiche commune
    types: { Item: ['groupe'] }
};
