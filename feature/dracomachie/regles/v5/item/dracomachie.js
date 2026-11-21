import { Science } from "../../../../science/regles/v5/science.js";
import { NephilimItemSheet } from "../../../../../module/item/nephilimItemSheet.js";
import { Version } from "../../../../../module/common/version.js";

export class DracomachieSheet extends NephilimItemSheet {

    /**
     * Taille d'ouverture par style, [largeur, hauteur] (voir NephilimItemSheet.TAILLES).
     */
    static TAILLES = {
        classique: [  960,  670 ],
        ashbury:   [  960,  670 ]
    };

    static DEFAULT_OPTIONS = {
        classes: ["vk-dracomachie"]
    }

    static PARTS = {
        main: {
            template: `systems/neph5e/feature/dracomachie/regles/v5/item/dracomachie.html`,
        }
    }

    /** 
     * @override
     */
    async _prepareContext(options) {
        return {
            ...await super._prepareContext(options),
            context: {
                cercles: Science.cerclesNommes('dracomachie')
            }
        }
    }

    /**
     * @override
     */
    async _onSubmit(event, form, formData) {

        // Les champs appartiennent à la version affichée : les clefs du formulaire portent
        // son préfixe, celui-là même que le gabarit a posé.
        const prefixe = Version.prefix(this.document, this.version);

        // Set element for passes
        if (formData.object[prefixe + ".cercle"] === "dracomachie@passes" || formData.object[prefixe + ".cercle"] === "dracomachie@charmes") {
            formData.object[prefixe + ".element"] = "choix"
        } else {
            formData.object[prefixe + ".element"] = new foundry.data.operators.ForcedDeletion();
            formData.object[prefixe + ".degre"] = new foundry.data.operators.ForcedDeletion();
        }

        // Update object
        await this.document.update(formData.object);
    }

}