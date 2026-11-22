import { NephilimItemSheet } from "../../../module/item/nephilimItemSheet.js";

/**
 * L'éditeur d'un groupe de compétences : son nom (l'en-tête), sa base (en v2), et ses compétences,
 * qu'on y dépose et qu'on en retire. Les versions de règles pour lesquelles il vaut se règlent
 * dans sa configuration, comme pour tout objet (voir ItemOptionsSelector).
 * Supprimer le groupe ne supprime pas ses compétences.
 */
export class GroupeSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  650,  550 ],
        ashbury:   [  900,  550 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-groupe"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/groupe/item/groupe.html`,
        }
    }

    /**
     * Le nom, les compatibilités et les compétences ne dépendent pas des règles : la fiche
     * s'affiche même pour une version où le groupe ne définit rien (v3, v5, eidolon), au lieu de la fiche
     * « version vide ».
     * @override
     */
    _configureRenderParts(options) {
        const parts = super._configureRenderParts(options);
        const style = game.settings.get('neph5e', 'styleItemSheet');
        parts.main.template = `systems/neph5e/feature/groupe/item/groupe-${style}.html`;
        return parts;
    }

    /**
     * @override
     */
    async _prepareContext(options) {
        return {
            ...await super._prepareContext(options),
            context: {
                // Les compétences, par ordre alphabétique ; celles qui n'existent plus à la fin
                competences: GroupeSheet.parNom(this.document.system.competences)
            }
        }
    }

    /**
     * @param sids The system identifiers of competences.
     * @returns them sorted by the name of their world item; unknown ones last.
     */
    static parNom(sids) {
        const nom = sid => game.items.find(i => i.sid === sid)?.name;
        return [...sids].sort((a, b) => {
            const na = nom(a), nb = nom(b);
            if (na == null || nb == null) return (na == null) - (nb == null);
            return na.localeCompare(nb);
        });
    }

    /**
     * Une compétence déposée rejoint le groupe ; déjà présente, rien.
     * @param event    The drop event.
     * @param document The dropped document.
     */
    async _onDrop(event, document) {
        event.preventDefault();
        if (document?.type !== 'competence') return;
        const competences = this.document.system.competences;
        if (competences.includes(document.sid)) return;
        await this.document.update({ 'system.competences': [...competences, document.sid] });
    }

    /**
     * La corbeille retire la compétence du groupe, sans la supprimer.
     * @override
     */
    async _onDelete(event, document) {
        if (document?.type !== 'competence') return;
        await this.document.update({
            'system.competences': this.document.system.competences.filter(sid => sid !== document.sid)
        });
    }

    /**
     * @override
     */
    async _onSubmit(event, form, formData) {
        const objet = formData.object;

        // Les compétences se changent par dépôt et par la corbeille : les champs cachés de leur
        // liste ne sont pas enregistrés
        for (const key of Object.keys(objet).filter(k => k.startsWith('system.competences.'))) {
            delete objet[key];
        }

        await this.document.update(objet);
    }

}
