import { AbstractFocus } from "../core/abstractFocus.js";
import { ActionDataBuilder } from "../core/actionDataBuilder.js";
import { Constants } from "../../module/common/constants.js";
import { EmbeddedItem } from "../../module/common/embeddedItem.js";
import { Science } from "../science/science.js";

export class Formule extends AbstractFocus {

    /**
     * @Override
     */
    get title() {
        return 'Jet de Formule';
    }

    /**
     * @Override
     */
    get sentence() {
        return 'NEPHILIM.tenteSelfFormule';
    }

    /**
     * @Override
     */
    get data() {
        const data = new ActionDataBuilder(this)
            .withType(Constants.SIMPLE)
            .withItem(this.item)
            .withBase('Formule', this.degre)
            .withBlessures('magique')
            .export();
        // Les éléments proposés pour une quintuple : ceux dont l'acteur a assez de materiae.
        data.elementsQuintuple = this.elementsQuintuple();
        return data;
    }

    /**
     * @Override
     */
    async finalize(result) {

        if (this.actor.system.options.gestionLaboratoire !== true) {
            return;
        }

        // If success, produce 1 dose
        if (result.success === true) {
            const quantite = this.embedded.system.quantite + 1;
            await this.embedded.update({ ['system.quantite']: quantite });

            // If not critical, spend materiae primae
            if (result.critical === false) {
                for (const [element, cout] of Object.entries(this.coutsEnMateriae())) {
                    const quantite = Math.max(0, this.actor.system.alchimie.primae[element].quantite - cout);
                    await this.actor.update({ ['system.alchimie.primae.' + element + ".quantite"]: quantite });
                }
            }

        }

    }

    /**
     * Mémorise l'élément choisi au lancement d'une quintuple : c'est lui qui est consommé
     * (voir coutsEnMateriae).
     * @Override
     */
    async roll(parameters) {
        this.elementQuintuple = parameters?.elt ?? null;
        await super.roll(parameters);
    }

    /**
     * @returns les materiae primae d'un seul élément consommées par une quintuple : 5 par
     *          degré de la formule.
     */
    coutQuintuple() {
        return 5 * this.item.system.degre;
    }

    /**
     * @returns les materiae primae de chaque élément consommées par une quintessence : 1 par
     *          degré de la formule.
     */
    coutQuintessence() {
        return this.item.system.degre;
    }

    /**
     * @returns les éléments dont l'acteur a assez de materiae primae pour une quintuple.
     */
    elementsQuintuple() {
        return Constants.ELEMENTS.filter(e => (this.actor.system.alchimie.primae[e]?.quantite ?? 0) >= this.coutQuintuple());
    }

    /**
     * @returns l'élément d'une quintuple lancée sans choix : le premier dont l'acteur a assez
     *          de materiae primae, comme la liste du dialogue. Null s'il n'y en a aucun.
     */
    elementQuintupleParDefaut() {
        return this.elementsQuintuple()[0] ?? null;
    }

    /**
     * @returns les materiae primae consommées par une réalisation, par élément :
     *          - un élément simple : le degré de la formule ;
     *          - une quintuple : 5 × degré de l'élément choisi au lancement ;
     *          - une quintessence : degré de chaque élément.
     */
    coutsEnMateriae() {
        const couts = {};
        const ajouter = (element, cout) => couts[element] = (couts[element] ?? 0) + cout;
        for (const element of this.item.system.elements) {
            switch (element) {
                case 'quintuple': {
                    const choisi = this.elementQuintuple ?? this.elementQuintupleParDefaut();
                    if (choisi != null) {
                        ajouter(choisi, this.coutQuintuple());
                    }
                    break;
                }
                case 'quintessence':
                    Constants.ELEMENTS.forEach(e => ajouter(e, this.coutQuintessence()));
                    break;
                default:
                    ajouter(element, this.item.system.degre);
            }
        }
        return couts;
    }

    /**
     * @Override
     */
    modifierLabel() {
        return "construct";
    }

    /**
     * @Override
     */
    modifier(parameters) {
        if (this.item.system.elements[0] === 'quintuple') {
            const substance = this.item.system.substance;
            const construct = this.actor.getConstruct(substance);
            if (parameters == null || parameters.elt == null) {
                const element = this.elementQuintupleParDefaut();
                return element == null ? 0 : construct[element] * 10;
            } else {
                return construct[parameters.elt] * 10;
            }
        } else {
            return 0;
        }
    }

    /**
     * @Override
     */
    async _createEmbeddedItem(previous) {

        // Create a new focus or move the focus to the new periode.
        await new EmbeddedItem(this.actor, this.sid)
            .withContext("Drop of a sort")
            .withDeleteExisting()
            .withData("focus", (previous == null ? false : previous.system.focus))
            .withData("status", (previous == null ? Constants.CONNU : previous.system.status))
            .withData("quantite", 0)
            .withData("transporte", 0)
            .withData("periode", this.periode)
            .withoutData('description', 'degre', 'cercle', 'enonce', 'substance', 'aire', 'duree')
            .create();

    }

    /**
     * @Override
     */
    getEmbeddedData() {
        return {
            difficulty: this.degre
        }
    }

    /**
     * @returns the owner actor of the used laboratory.
     */
    getOwner() {
        if (this.actor.type === 'figure') {
            const sid = this.actor.system.alchimie.courant;
            return sid == null ? this.actor : game.actors.find(i => i.sid === sid);
        } else {
            return null;
        }
    }

    /**
     * @return -100 if uncastable, the value otherwise
     */
    get rawDegre() {

        if (this.embedded == null) {
            return -100;
        }

        if (this.embedded.system.status === 'connu') {
            return -101;
        }

        if (this.embedded.system.focus !== true && this.embedded.system.status === 'dechiffre') {
            return -102;
        }

        // Retrieve the degre of the cercle used to cast the focus
        const science = Science.scienceOf(this.actor, this.item.system.cercle).degre;
        if (science === 0) {
            return -107;
        }

        const owner = this.getOwner();
        const construct = owner == null ? null : owner.getConstruct(this.item.system.substance);

        // Construct inactif
        if (construct?.active !== true) {
            return -108;
        }

        // Construct pas au niveau requis
        if (construct.degre === "oeuvreAuNoir" && (this.item.system.cercle === "oeuvreAuBlanc" || this.item.system.cercle === "oeuvreAuRouge")) {
            return -109;
        }

        // Construct pas au niveau requis
        if (construct.degre === "oeuvreAuBlanc" && this.item.system.cercle === "oeuvreAuRouge") {
            return -109;
        }

        // Vous ne possédez pas les materiae primae necessaires
        for (let element of this.item.system.elements) {

            switch (element) {
                case 'air':
                case 'eau':
                case 'feu':
                case 'lune':
                case 'terre':
                    if (this.actor.system.alchimie.primae[element].quantite < this.item.system.degre) {
                        return -110;
                    }
                    break;

                // Au moins un élément pourvu de 5 × degré materiae primae.
                case 'quintuple':
                    if (this.elementsQuintuple().length === 0) {
                        return -110;
                    }
                    break;

                // Degré materiae primae de chaque élément.
                case 'quintessence':
                    if (Constants.ELEMENTS.some(e => this.actor.system.alchimie.primae[e].quantite < this.coutQuintessence())) {
                        return -110;
                    }
                    break;

            }

        }

        // Retrieve all elements used to cast the focus
        // All elements must be owned by the construct
        let ka = 0;
        switch (this.item.system.cercle) {
            case 'oeuvreAuNoir':
                ka = construct[this.item.system.elements[0]] ?? 0
                if (ka < 1) {
                    return -111;
                }
                break;
            case 'oeuvreAuBlanc':
                ka = Math.min(construct[this.item.system.elements[0]] ?? 0, construct[this.item.system.elements[1]] ?? 0);
                if (ka < 1) {
                    return -111;
                }
                break;
            case 'oeuvreAuRouge':
                switch (this.item.system.elements[0]) {
                    case 'quintessence':
                        ka = Math.min(construct['air'], construct['eau'], construct['feu'], construct['lune'], construct['terre']);
                        if (ka < 1) {
                            return -111;
                        }
                        break;
                    case 'quintuple':
                        ka = 0;
                        break;
                }
                break;
        }

        // Retrieve the degre of the focus to cast
        const focus = this.item.system.degre;

        // Final result
        return science + ka - focus;




    }

}