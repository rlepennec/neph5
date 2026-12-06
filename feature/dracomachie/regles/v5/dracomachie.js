import { AbstractFocus } from "../../../core/regles/v5/abstractFocus.js";
import { Version } from "../../../../module/common/version.js";
import { ActionDataBuilder } from "../../../core/regles/v5/actionDataBuilder.js";
import { Constants } from "../../../../module/common/regles/v5/constants.js";
import { Science } from "../../../science/regles/v5/science.js";

export class Dracomachie extends AbstractFocus {

    /**
     * @Override
     */
    get title() {
        return "Jet de dracomachie";
    }

    /**
     * @Override
     */
    get sentence() {
        switch (this.domaine) {
            case 'charmes':
                return 'NEPHILIM.tenteSelfDracomachieCharmes';
            case 'rites':
                return 'NEPHILIM.tenteSelfDracomachieRites';
            case 'passes':
                return 'NEPHILIM.tenteSelfDracomachiePasses';
        }
    }

    /**
     * @Override
     */
    get data() {

        switch (this.domaine) {

            case 'charmes':
                return new ActionDataBuilder(this)
                    .withType(Constants.SIMPLE)
                    .withItem(this.item)
                    .withElement(this.element)
                    .withOpposition("effetDragon")
                    .withConditions(["lienAnalogiqueAvec", "lienAnalogiqueSans"])
                    .withBase('Charme', this.degre)
                    .withBlessures('magique')
                    .export();

            case 'rites':
                return new ActionDataBuilder(this)
                    .withType(Constants.SIMPLE)
                    .withItem(this.item)
                    .withElement(this.element)
                    .withBase('Rite', this.degre)
                    .withBlessures('magique')
                    .export();

            case 'passes':
                return new ActionDataBuilder(this)
                    .withType(Constants.SIMPLE)
                    .withItem(this.item)
                    .withElement(this.element)
                    .withOpposition("effetDragon")
                    .withBase('Passe', this.degre)
                    .withBlessures('magique')
                    .withNote(this.contraint(5))
                    .export();

        }

    }

    /**
     * @return -100 if uncastable, the value otherwise
     */
    get rawDegre() {

        // Retrieve the degre of the cercle used to cast the focus
        const science = Science.scienceOf(this.actor, Version.data(this.item).cercle).degre;
        if (science === 0) {
            return -112;
        }

        switch (this.domaine) {
            case 'charmes':
                 return science;
            case 'rites':
                return science;
            case 'passes':
                const focus = Version.data(this.item).degre;
                return science - (focus == null ? 0 : focus);
            default:
                return -100;
        }

    }

    /**
     * @Override
     */
    note(parameters) {
        return this.contraint(parameters?.opposition);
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
     * @Override
     */
    modifier(parameters) {
        switch (this.domaine) {
            case 'charmes': {
                const condition = this.condition(parameters);
                const ka = parameters == null ? this.actor.regles.getKa('air') : parameters.ka;
                const menace = parameters?.opposition == null ? 50 : parameters.opposition * 10;
                return ka - menace - condition;
            }
            case 'passes': {
                const ka = parameters == null ? this.actor.regles.getKa('air') : parameters.ka;
                const menace = parameters?.opposition == null ? 50 : parameters.opposition * 10;
                return ka - menace;
            }
            default:
                return 0;
        }
    }

    /**
     * Détaille le modificateur : Ka Air, menace et, pour un charme, la condition.
     * @Override
     */
    modifierTerms(parameters, termes) {
        if (this.domaine !== 'charmes' && this.domaine !== 'passes') {
            return super.modifierTerms(parameters, termes);
        }
        const ka = parameters == null ? this.actor.regles.getKa('air') : parameters.ka;
        const menace = parameters?.opposition == null ? 50 : parameters.opposition * 10;
        let total = AbstractFocus.terme(termes, "Ka Air", ka);
        total += AbstractFocus.terme(termes, "menace", -menace);
        if (this.domaine === 'charmes') {
            total += AbstractFocus.terme(termes, "condition", -this.condition(parameters));
        }
        return total;
    }

    /**
     * @Override
     */
    condition(parameters) {
        switch (this.domaine) {
            case 'charmes': {
                if (parameters?.condition === 'lienAnalogiqueSans') {
                    return parameters?.opposition == null ? 50 : parameters.opposition * 10;
                } else {
                    return 0;
                }
            }
            default:
                return 0;
        }
    }

    /**
     * 
     */
    get domaine() {
        const science = Science.scienceOf(this.actor, Version.data(this.item).cercle);
        return Version.data(science.item).key.replace("dracomachie@","");
    }

    /**
     * 
     */
    get element() {
        switch (this.domaine) {
            case 'charmes':
                return null;
            case 'rites':
                return null;;
            case 'passes':
                return 'choix';
            default:
                return null;;
        }
    }

    contraint(menace) {
        const science = Science.scienceOf(this.actor, Version.data(this.item).cercle);
        const contraint = menace <= this.actor.regles.ka && menace <= science.degre;
        return contraint ? "L'effet dragon est contraint automatiquement" : "L'effet dragon n'est pas contraint automatiquement";
    }

}