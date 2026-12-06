import { CustomHandlebarsHelpers } from "../common/handlebars.js";
import { DocumentIdentifier } from "../common/documentIdentifier.js";
import { FormuleDataModel } from "../../feature/alchimie/item/formule.mjs";
import { InvocationDataModel } from "../../feature/kabbale/item/invocation.mjs";
import { Periode } from "../../feature/periode/periode.js";
import { VecuDataModel } from "../../feature/vecu/item/vecu.mjs";

export class NephilimItem extends Item {

    /**
     * Default artwork configuration for each Document type and sub-type.
     */
    static defaultArtwork = {
        Item: {
            cercle: "systems/neph5e/assets/icons/voie.webp",
            chute: "systems/neph5e/assets/icons/chute.webp",
            competence: "systems/neph5e/assets/icons/competence.webp",
            periode: "systems/neph5e/assets/icons/periode.webp",
            vecu: "systems/neph5e/assets/icons/vecu.webp",
        }
    }

    /**
     * Item types whose illustration is driven by one of their system fields.
     * Adding a type here is enough: create, update and sheet opening all go
     * through this single table.
     */
    static illustrations = {
        formule: FormuleDataModel.ILLUSTRATION,
        invocation: InvocationDataModel.ILLUSTRATION
    };

    /**
     * @returns the illustration rule of the current item, or null if its
     *          illustration is freely chosen.
     */
    get illustration() {
        return NephilimItem.illustrations[this.type] ?? null;
    }

    /** 
     * @override
     */
    static getDefaultArtwork(itemData={}) {
        const { type } = itemData;
        const { img } = super.getDefaultArtwork(itemData);
        return { img: NephilimItem.defaultArtwork.Item[type] ?? img };
    }

    /**
     * @returns the system identifier.
     */
    get sid() {
        return this?.system?.id;
    }

    /**
     * @returns un identifiant métier qu'aucun item du monde ne porte.
     */
    static identifiantLibre() {
        let sid;
        do {
            sid = CustomHandlebarsHelpers.UUID();
        } while (game.items.find(i => i.sid === sid) != null);
        return sid;
    }

    /**
     * @returns the item description from the embedded or the original item if necessary.
     */
    get description() {
        if (this.system.hasOwnProperty('description')) {
            return this.system.description;
        }
        if (this.sid != null) {
            const original = game.items.find(i => i.sid === this.sid);
            if (original != null) {
                return original.system.description;
            }
        }
        return null;
    }

    async _preCreate(data, options, user) {
        const allowed = await super._preCreate(data, options, user);
        if (allowed === false) return false;
        // Un item EMBARQUÉ doit conserver le system.id de sa source : c'est le
        // lien entre l'item du monde et sa copie sur la fiche. EmbeddedItem
        // crée l'embarqué par item.toObject(), identifiant compris, et le
        // retrouve par actor.items.find(i => i.sid === sid). On ne régénère
        // donc jamais l'identifiant d'un embarqué, sauf s'il n'en a aucun.
        const duplicated = data._stats?.duplicateSource != null && !this.isEmbedded;
        const absent = data.system?.id == null || data.system?.id === "";

        // Filet de sécurité ajouté : un identifiant déjà porté par un item du
        // monde. Couvre le copier-coller et le ré-import d'un item déjà présent,
        // que duplicateSource ne marque pas. Laisser l'identifiant au premier ne
        // casse aucun lien : game.items.find renvoie déjà celui-là.
        const pris = !this.isEmbedded && !duplicated && !absent
            && game.items.find(i => i.sid === data.system.id) != null;

        if (duplicated || absent || pris) {
            this.updateSource({ "system.id": NephilimItem.identifiantLibre() });
        }

        // An item created on a value other than the default one must carry the
        // illustration of that value, not the one of the default value.
        const illustration = this.illustration;
        if (illustration != null) {
            const created = { system: foundry.utils.duplicate(data.system ?? {}) };
            if (illustration.align(created)) {
                this.updateSource({ "system.illustration": created.system.illustration });
            }
        }

    }

    /**
     * @override
     */
    async _preUpdate(changes, options, user) {
        const allowed = await super._preUpdate(changes, options, user);
        if (allowed === false) return false;

        // The illustration follows its driving field as long as the user has not
        // chosen one himself.
        const illustration = this.illustration;
        if (illustration != null) {
            illustration.align(changes, {
                [illustration.field]: this.system[illustration.field],
                illustration: this.system.illustration
            });
        }

    }

    /**
     * @override
     */
    prepareData() {
        super.prepareData();
        if (this.img === 'icons/svg/item-bag.svg') {
            const root = "systems/neph5e/assets/icons/";
            switch (this.type) {
                case 'alchimie':
                case 'ordonnance':
                case 'magie':
                    this.img = root + "voie.webp";
                    break;

                case 'rituel':
                    this.img = root + "epee.webp";
                    break;
               
                case 'technique':
                    this.img = root + "baton.webp";
                    break;

                case 'tekhne':
                    this.img = root + "coupe.webp";
                    break;

                default:
                    this.img = root + this.type + ".webp";
                    break;
            }
        }
    }

    /**
     * Nettoie le monde des références aux items supprimés.
     *
     * Ce nettoyage se fait une fois par opération de suppression, et non dans _onDelete.
     * Foundry appelle _onDelete pour chaque document supprimé sans l'attendre, et sur
     * tous les clients connectés. Supprimer plusieurs items d'un coup lançait donc des
     * mises à jour concurrentes des mêmes documents : chacune partait de l'état d'avant,
     * la dernière écrite l'emportait, et des références aux items supprimés restaient
     * (compétences d'un vécu, chaînage des périodes...).
     *
     * Les items sont traités l'un après l'autre, sur un seul client : le MJ actif, ou à
     * défaut l'auteur de la suppression. La suppression d'un item de compendium ne
     * touche pas le monde.
     *
     * @Override
     */
    static async _onDeleteOperation(documents, operation, user) {
        await super._onDeleteOperation(documents, operation, user);

        // Only world items
        if (operation.pack != null || operation.parent != null) {
            return;
        }

        // Only one client
        const designated = game.users.activeGM ?? user;
        if (designated?.id !== game.user.id) {
            return;
        }

        // One deleted item after the other
        for (let item of documents) {
            await item._onDeleteWorldItem();
        }
    }

    /**
     * Removes the references to the current deleted world item.
     */
    async _onDeleteWorldItem() {

        // Specific processing
        switch (this.type) {

            case 'catalyseur':

                // Remove the catalyseur reference from formule items
                for (let item of game.items.filter(i => i.type === 'formule')) {
                    await item.deleteCatalyseur(this);
                }

                break;

            case 'competence':

                // Delete the competence from each actor of the world and scenes
                await this._actors('deleteCompetence');

                // Delete from all vecus of the world
                for (let item of game.items.filter(i => i.type === 'vecu')) {
                    await item.deleteCompetence(this);
                }

                // Delete from all armes of the world
                for (let item of game.items.filter(i => i.type === 'arme' && i.system.competence === this.sid)) {
                    await item.update({ ['system.competence']: null });
                }

                break;

            case 'formule':

                // Delete from all formules of the world
                for (let item of game.items.filter(i => i.type === "formule")) {
                    await item.deleteVariante(this);
                }

                break;

            case 'magie':

                // Delete from all sorts of the world
                for (let item of game.items.filter(i => i.type === "sort" || i.type === "habitus")) {
                    await item.deleteMagie(this);
                }

                break;

            case 'periode':

                // Update each actor of the world and scenes
                await this._actors('deletePeriode', null, this.sid);

                // Delete from all vecus of the world
                for (let item of game.items.filter(i => i.type === 'vecu' && i.system.periode === this.sid)) {
                    await item.update({ ['system.periode']: null });
                }

                break;

            case 'vecu':

                // Update each actor of the world and scenes
                await this._actors('deleteVecu');

                // Delete from all armes of the world
                for (let item of game.items.filter(i => i.type === 'arme' && i.system.competence === this.sid)) {
                    await item.update({ ['system.competence']: null });
                }

                break;

        }

        // Delete embedded actor items according to the system identifier
        for (let actor of game.actors) {
            for (let item of actor.items.filter(i => i.sid === this.sid)) {
                await actor.deleteEmbeddedDocuments('Item', [item.id]);
            }
            if (actor.system?.manoeuvres?.esquive === this.sid) {
                await actor.update({ ['system.manoeuvres.esquive']: null });
            }
            if (actor.system?.manoeuvres?.lutte === this.sid) {
                await actor.update({ ['system.manoeuvres.lutte']: null });
            }
        }
        for (let scene of game.scenes) {
            for (let token of scene.tokens) {
                if (token.actor != null) {
                    for (let item of token.actor.items.filter(i => i.sid === this.sid)) {
                        await token.actor.deleteEmbeddedDocuments('Item', [item.id]);
                    }
                    if (token.actor.system?.manoeuvres?.esquive === this.sid) {
                        await token.actor.update({ ['system.manoeuvres.esquive']: null });
                    }
                    if (token.actor.system?.manoeuvres?.lutte === this.sid) {
                        await token.actor.update({ ['system.manoeuvres.lutte']: null });
                    }
                }
            }
        }

    }

    /**
     * Deletes the specified competence from the current vecu item.
     * @param item The competence item to remove from the vecu item.
     */
    async deleteCompetence(item) {
        const competences = foundry.utils.duplicate(this.system.competences ?? []);
        const i = competences.findIndex(o => item.sid === o);
        if (i !== -1) {
            competences.splice(i, 1);
            await this.update({ ["system.competences"]: competences });
        }
    }

    /**
     * Deletes the specified magie.
     * @param {*} item The item to delete.
     */
    async deleteMagie(item) {
        const voies = foundry.utils.duplicate(this.system.voies ?? []);
        const i = voies.findIndex(o => item.sid === o);
        if (i !== -1) {
            voies.splice(i, 1);
            await this.update({ ["system.voies"]: voies });
        }
    }

    /**
     * Delete the specified variante.
     * @param {*} item The system item of the item to delete.
     */
    async deleteVariante(item) {
        const variantes = foundry.utils.duplicate(this.system.variantes ?? []);
        const i = variantes.findIndex(o => item.sid === o);
        if (i !== -1) {
            variantes.splice(i, 1);
            await this.update({ ["system.variantes"]: variantes });
        }
    }

    /**
     * Delete the specified catalyseur.
     * @param item The system item of the catalyseur to delete from the formule.
     */
    async deleteCatalyseur(item) {
        const catalyseurs = foundry.utils.duplicate(this.system.catalyseurs ?? []);
        const i = catalyseurs.findIndex(o => item.sid === o);
        if (i !== -1) {
            catalyseurs.splice(i, 1);
            await this.update({ ["system.catalyseurs"]: catalyseurs });
        }
    }

    /**
     * Updates the list of referenced items by adding the specified item.
     * Reset the degre to 0 if dropped again.
     * @param {*} item The item to drop.
     * @param {*} refs The collection in which to push the dropped item.
     * @param {*} name The name of the collection in which to push the dropped item.
     */
    async updateItemRefs(item, refs, name) {

        // Retrieve the system identifier of the dropped item
        const sid = item.id;

        // Retrieve the current references of the current item
        const references = refs == null ? [] : foundry.utils.duplicate(refs);

        // Add the reference if not found
        if (references.find(i => i === sid) == null) {
            references.push(sid);
        }

        await this.update({ [name]: references });

    }

    /**
     * Update the referenced item by setting the specified item.
     * 
     * @param {*} name The name of the field to set. 
     * @param {*} ref  The item reference to drop.
     */
    async updateItemRef(name, ref) {
        const system = foundry.utils.duplicate(this.system);
        system[name] = ref
        await this.update({ ['system']: system });
    }

    /**
     * Deletes the reference of the objet to delete.
     * @param {*} fsid       The full system identifier of the document for which to delete references. 
     * @param {*} references The current references.
     * @param {*} name       The name of the document property which defines the array of references.
     */
    async deleteReference(fsid, references, name) {

        const sid = new DocumentIdentifier(fsid).sid;

        // Retrieve the current references of the item
        const refs = foundry.utils.duplicate(references);

        // Remove the reference
        const index = refs.findIndex(i => i === sid);
        if (index != -1) {
            refs.splice(index, 1);
        }

        // Update the references of the item
        await this.update({ [name]: refs });

    }

    /**
     * @param callback The name of the method of the actor item object to call.
     * @param type     The optional actor type to match.
     * @param arg      The argument passed to the callback, the item itself by default.
     * @returns actors of the world and actors of the scenes.
     */
    async _actors(callback, type, arg = this) {

        // Process each actor of the world and scenes
        for (let actor of game.actors) {
            if (type == null || actor.type === type) {
                await actor[callback](arg);
            }
        }

        // Process each actor of the scenes
        for (let scene of game.scenes) {
            for (let token of scene.tokens) {
                if (token.actor != null && (type == null || token.actor.type === type)) {
                    await token.actor[callback](arg);
                }
            }
        }

    }

    /**
     * @return the status of the item, which can be connu, dechiffre, appris or tatoue.
     */
    get getStatus() {
        return game.i18n.localize('NEPHILIM.' + this.system.status)
    }

    /**
     * @returns true if the periode is active according to his activation and the current one.
     */
    get actif() {
        return new Periode(this.actor, this).actif();
    }

    /**
     * Un lien vers un item (chat, description...) ouvre sa fiche. Sans droit de lecture,
     * la fiche refuse de s'afficher et Foundry ne le signale que dans la console : le
     * joueur cliquait sans rien voir. Il est désormais averti.
     *
     * Un lien vers une copie embarquée (celui du chat après un jet) s'ouvre comme depuis la
     * fiche du personnage : la copie ne porte pas la description, le degré, le cercle… de
     * l'item du monde, et sa fiche seule paraissait vide.
     * @override
     */
    _onClickDocumentLink(event) {
        if (this.sheet?.isVisible === false) {
            ui.notifications.error("Vous n'avez pas les droits de lecture sur « " + this.name + " ».");
            return null;
        }
        if (this.isEmbedded === true && this.actor != null) {
            return this.openAsFromActor(event);
        }
        return super._onClickDocumentLink(event);
    }

    /**
     * Ouvre cette copie embarquée comme la fiche du personnage l'ouvre (voir
     * NephilimActorSheet._onOpenLink) : selon la fonctionnalité, la fiche de l'item du monde
     * avec les données du personnage, ou celle de la copie. Si l'item à ouvrir n'est pas
     * lisible par l'utilisateur, la fiche de la copie s'ouvre, comme avant.
     * @param event The triggering click event.
     */
    async openAsFromActor(event) {
        // Import dynamique : FeatureBuilder importe les fonctionnalités, qui importent ce module.
        const { FeatureBuilder } = await import("../../feature/core/featureBuilder.js");
        const feature = new FeatureBuilder(this.actor)
            .withScope("actor")
            .withEmbeddedItem(this.id)
            .withOriginalItem(this.sid)
            .create();
        if (feature != null && feature.openingItem()?.sheet?.isVisible !== false) {
            return await feature.editEmbeddedItem();
        }
        return super._onClickDocumentLink(event);
    }

    static initializeEmbedded(data) {
        delete data._id;
        switch (data.type) {
            case 'vecu':
                VecuDataModel.initializeEmbedded(data);
                break;
        }
    }

}