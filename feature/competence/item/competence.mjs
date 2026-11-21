import { ChunkField } from "../../../module/field/chunkField.js";
import { VersionField } from "../../../module/field/versionField.js";
import { Constants } from "../../../module/common/regles/v5/constants.js";
import { ConstantsV3 } from "../../../module/common/regles/v3/constants.js";
import { UUIDField } from "../../../module/field/UUIDField.js";
import { VersionMigration } from "../../../module/migration/versionMigration.js";

/**
 * [V14] Premier modèle porté aux versions de règles.
 *
 * CE QUI RESTE À LA RACINE : ce qui ne dépend pas des règles. L'identifiant, parce qu'il
 * désigne l'objet et non ce qu'il vaut — toute la machinerie des références passe par lui,
 * via l'accesseur `sid`. L'illustration, parce qu'une compétence garde son image d'une
 * édition à l'autre, et que le système la pose lui-même à la création comme à la
 * duplication.
 *
 * CE QUI PASSE EN VERSION : la description, propre à chaque édition (une même compétence peut
 * être décrite différemment d'une version à l'autre), et les notions de règles :
 *   - v2 : la description ;
 *   - v3 : la description, la caractéristique et la difficulté (listes de choix, voir ConstantsV3) ;
 *   - v5 et eidolon : la description et l'élément.
 *
 * Une version n'est utilisable que si son jeu de règles déclare la compétence compatible (voir
 * Version.compatible) : déclarer ses champs ici ne suffit pas.
 */
export class CompetenceDataModel extends foundry.abstract.TypeDataModel {

    static defineSchema() {
        return {
            id: new UUIDField(
                {
                    required: true
                }
            ),
            illustration: new foundry.data.fields.FilePathField
            (
                {
                    categories: ["IMAGE"],
                    initial: "systems/neph5e/assets/vk/items/competence.webp"
                }
            ),
            versions: new ChunkField
            (
                {
                    v2: new VersionField
                    (
                        {
                            description: new foundry.data.fields.StringField
                            (
                                {
                                    required: false
                                }
                            )
                        },
                        { scope: 'v2' }
                    ),
                    v3: new VersionField
                    (
                        {
                            description: new foundry.data.fields.StringField
                            (
                                {
                                    required: false
                                }
                            ),
                            caracteristique: new foundry.data.fields.StringField
                            (
                                {
                                    initial: 'agile',
                                    choices: ConstantsV3.CARACTERISTIQUES
                                }
                            ),
                            difficulte: new foundry.data.fields.StringField
                            (
                                {
                                    initial: 'assezComplexe',
                                    choices: ConstantsV3.DIFFICULTES
                                }
                            )
                        },
                        { scope: 'v3' }
                    ),
                    v5: new VersionField
                    (
                        {
                            description: new foundry.data.fields.StringField
                            (
                                {
                                    required: false
                                }
                            ),
                            element: new foundry.data.fields.StringField
                            (
                                {
                                    initial: 'air',
                                    choices: Constants.ELEMENTS
                                }
                            )
                        },
                        { scope: 'v5' }
                    ),
                    eidolon: new VersionField
                    (
                        {
                            description: new foundry.data.fields.StringField
                            (
                                {
                                    required: false
                                }
                            ),
                            element: new foundry.data.fields.StringField
                            (
                                {
                                    initial: 'air',
                                    choices: Constants.ELEMENTS
                                }
                            )
                        },
                        { scope: 'eidolon' }
                    )
                },
                { scope: 'versions' }
            )
        }
    }

    /**
     * Le crochet que Foundry appelle avant d'élaguer les champs hors schéma — le seul
     * endroit d'où l'ancienne forme est encore lisible. Ce qu'il déplace est décrit dans
     * VersionMigration, avec les migrations : le modèle décrit une forme, il n'a pas à
     * raconter d'où elle vient.
     * @param source The raw source data, as stored.
     * @returns the migrated source data.
     */
    static migrateData(source) {
        // [1.8.0] La caractéristique et la difficulté v3 furent d'abord des textes libres : une
        // valeur hors des listes est retirée, la valeur initiale la remplace. À retirer avec les
        // passerelles.
        const v3 = source?.versions?.v3;
        if (v3 != null) {
            if (v3.caracteristique !== undefined && !ConstantsV3.CARACTERISTIQUES.includes(v3.caracteristique)) delete v3.caracteristique;
            if (v3.difficulte !== undefined && !ConstantsV3.DIFFICULTES.includes(v3.difficulte)) delete v3.difficulte;
        }
        return VersionMigration.apply('competence', source);
    }

}
