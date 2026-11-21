import { DocumentIdentifier } from "../../../module/common/documentIdentifier.js";
import { Version } from "../../../module/common/version.js";
import { NephilimItemSheet } from "../../../module/item/nephilimItemSheet.js";

export class PeriodeSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  750,  795 ],
        ashbury:   [  900,  780 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-periode"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/periode/item/periode.html`,
        }
    }

    /** 
     * @override
     */
    async _prepareContext(options) {
        return {
            ...await super._prepareContext(options),
            context: {
                vecus: this._getVecus(this.document.system.id)
            }
        }
    }

    /**
     * This function catches the drop on a periode. The dropped item can be
     *   - a vecu
     * @param event The drop event.
     */
	async _onDrop(event, document) {
        event.preventDefault();
        switch (document.type) {
            case "vecu":
                await document.update({ [Version.path(document, 'periode')]: this.document.sid });
                await this.render(true);
                break;

        }
    }

    /**
     * @override
     */
    async _onDelete(event, target) {
        const identifier = new DocumentIdentifier(target);
        const document = identifier.toDocument();
        switch (document.type) {
            case 'vecu':
                await document.update({ [Version.path(document, 'periode')]: null });
                await this.render(true);
                break;
        }
    }

    /**
     * Gets the vecus of the specified periode.
     * @param periode The uuid of the periode.
     * @return the array of the uuid od the vecus.
     */
    _getVecus(periode) {
        const vecus = [];
        for (let vecu of game.items.filter(i => i.type === 'vecu' && Version.data(i).periode === periode)) {
            vecus.push(vecu.sid);
        }
        return vecus;
    }

}