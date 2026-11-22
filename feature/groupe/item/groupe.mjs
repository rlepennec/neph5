import { ChunkField } from "../../../module/field/chunkField.js";
import { VersionField } from "../../../module/field/versionField.js";
import { UUIDField } from "../../../module/field/UUIDField.js";
import { Version } from "../../../module/common/version.js";

/**
 * Un groupe de compétences (voir Groupe).
 *
 * CE QUI RESTE À LA RACINE : ce qui ne dépend pas des règles. L'identifiant, l'illustration et
 * ses compétences (leurs sid), partagées par toutes les versions.
 *
 * CE QUI PASSE EN VERSION : `enabled`, qui dit si le groupe vaut pour cette version de règles
 * (ses compétences y sont alors actives, voir Groupe), la description, propre à chaque version
 * et facultative, et, en v2 seulement, la base du groupe, une caractéristique ou un calcul sur
 * les caractéristiques, seulement enregistrée pour l'instant.
 *
 * Le groupe est compatible avec v2, v3, v5 et eidolon : leurs jeux le déclarent dans `types`
 * (voir Version.compatible), avec sa fiche commune.
 */
export class GroupeDataModel extends foundry.abstract.TypeDataModel {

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
            competences: new foundry.data.fields.ArrayField
            (
                new foundry.data.fields.StringField(),
                {
                    initial: []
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
                            ),
                            base: new foundry.data.fields.StringField
                            (
                                {
                                    initial: ""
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
     * Les compatibilités d'un groupe d'avant VersionField (une liste de versions à la racine)
     * deviennent son `enabled` dans chaque version.
     * @param source The raw source data, as stored.
     * @returns the migrated source data.
     */
    static migrateData(source) {
        if (Array.isArray(source?.compatibilites)) {
            source.versions ??= {};
            for (const version of Version.ALL) {
                source.versions[version] ??= {};
                source.versions[version].enabled = source.compatibilites.includes(version);
            }
            delete source.compatibilites;
        }
        // [1.8.0] La base fut d'abord rangée en v5 : elle passe en v2, sans écraser une base v2
        // déjà saisie. À retirer avec les passerelles.
        const v5 = source?.versions?.v5;
        if (v5 != null && 'base' in v5) {
            source.versions.v2 ??= {};
            if (source.versions.v2.base === undefined) source.versions.v2.base = v5.base;
            delete v5.base;
        }
        return super.migrateData(source);
    }

}
