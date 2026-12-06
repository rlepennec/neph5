import { AbstractFeature } from "./abstractFeature.js";
import { ActionDialog } from "./actionDialog.js";
import { Constants } from "../../../../module/common/regles/v5/constants.js";
import { NephilimChat } from "../../../../module/common/regles/v5/chat.js";

export class ReactionRoll extends AbstractFeature {

    /**
     * Constructor.
     * @param actor   The actor which performs the action.
     * @param purpose The purpose of the initial action.
     * @param result  The result of the initial action.
     */
    constructor(actor, purpose, result) {
        super(actor);
        this.result = result;
        this.item = purpose;
        this.base = 0;
    }

    /**
     * @Override
     */
    get title() {
        return "Jet d'Opposition";
    }

    /**
     * @Override
     */
    get sentence() {
        return "La situation n'est pas si simple";
    }

    /**
     * @Override
     */
    get data() {
        return {
            self: this,
            actor: this.actor,
            sentence: this.sentence,
            img: this.img,
            name: "Opposition",
            base: {
                name: 'Opposition',
                difficulty: this.base * 10
            },
            opposed: true
        }
    }

    /**
     * @Override
     */
    get img() {
        return 'systems/neph5e/assets/icons/opposition.webp';
    }

    /**
     * @param base The base value to set. 
     * @returns the instance.
     */
    withBase(base) {
        this.base = base;
        return this;
    }

    /**
     * @Override
     */
    difficulty(parameters) {
        return AbstractFeature.toInt(this.base * 10)
             + AbstractFeature.toInt(parameters?.modifier);
    }

    /**
     * Décompose la difficulté, terme à terme comme difficulty().
     * @Override
     */
    difficultyTerms(parameters) {
        const termes = [];
        let total = AbstractFeature.toInt(this.base * 10);
        termes.push("base " + total);
        total += AbstractFeature.terme(termes, "modificateur", parameters?.modifier);
        return { termes, total };
    }

    /**
     * @Override
     */
    async initializeRoll() {
        // [V14] render() est asynchrone : sans await, initializeRoll() rendait la main
        // avant que la fenetre existe. Le hook d'opposition enchainait alors sur le
        // retrait du drapeau pendant que le rendu courait encore.
        await new ActionDialog(this.actor, this)
            .withTitle(this.title)
            .withTemplate("systems/neph5e/feature/core/regles/v5/action.hbs")
            .withData(this.data)
            .render(true);
    }

    /**
     * @Overrides
     */
    async apply(result) {
        await new NephilimChat(this.actor)
            .withTemplate("systems/neph5e/feature/core/regles/v5/chat.hbs")
            .withData({
                actor: this.actor,
                richSentence: this.sentenceOf(result),
                img: this.img,
                total: result.roll._total,
                detailsJet: result.details,
            })
            .withRoll(result.roll)
            .create();
    }

    /**
     * @Overrides
     */
    sentenceOf(result) {
        switch (AbstractFeature.winner(this.result, result)) {
            case Constants.ACTION:
                return " parvient à ses fins";
            case Constants.REACTION:
            case Constants.TIE:
                return " ne parvient pas à ses fins";
        }
    }

}