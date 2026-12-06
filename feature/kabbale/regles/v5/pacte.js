import { AbstractFeature } from "../../../core/regles/v5/abstractFeature.js";
import { Version } from "../../../../module/common/version.js";
import { ActionDialog } from "../../../core/regles/v5/actionDialog.js";
import { Constants } from "../../../../module/common/regles/v5/constants.js";
import { Health } from "../../../core/regles/v5/health.js";
import { IncarnationsV5 } from "../../../incarnation/regles/v5/incarnations.js";
import { NephilimChat } from "../../../../module/common/regles/v5/chat.js";
import { Ordonnance } from "./ordonnance.js";

export class Pacte extends AbstractFeature {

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
        this.base = Version.data(purpose).degre;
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
        return this.item.name + " s'oppose à l'invocateur";
    }

    /**
     * @Override
     */
    get data() {
        return {
            self: this,
            actor: this.actor,
            sentence: this.sentence,
            img: this.item.img,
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
        // Une seule phrase conclut l'invocation : celle du résultat, sous le jet de la créature.
        await new NephilimChat(this.actor)
            .withTemplate("systems/neph5e/feature/core/regles/v5/chat.hbs")
            .withData({
                actor: this.actor,
                richSentence: this.sentence,
                img: this.item.img,
                total: result.roll._total,
                detailsJet: result.details,
                result: this.sentenceOf(result)
            })
            .withRoll(result.roll)
            .create();
        if (AbstractFeature.winner(this.result, result) === Constants.ACTION) {
            await this.etablir();
        } else {
            await Pacte.subir(this.actor, this.item);
        }
    }

    /**
     * Le pacte est établi : l'invocation de l'invocateur le porte désormais, et les invocations
     * suivantes de la créature seront des jets simples (voir Invocation.data). Sauf avec une
     * créature d'un autre monde de kabbale que celui de l'ordonnance : le pacte ne vaut que
     * pour cette invocation.
     */
    async etablir() {
        if (!Ordonnance.pacteDefinitif(this.actor, this.item)) {
            return;
        }
        // Le pacte va à l'exemplaire de l'incarnation courante, créé au besoin
        const incarnations = new IncarnationsV5(this.actor);
        const invocation = incarnations.exemplaireEffectif(this.item?.system?.id);
        if (invocation != null && Version.data(invocation).pacte !== true) {
            await incarnations.ecrire(invocation, { pacte: true });
        }
    }

    /**
     * Pacte manqué : l'invocateur subit autant de dommages magiques que le degré de la créature.
     * @param actor L'invocateur.
     * @param item  L'invocation du monde (ou ses données) : la créature.
     */
    static async subir(actor, item) {
        await Health.subir(actor, 'magique', AbstractFeature.toInt(Version.data(item).degre));
    }

    /**
     * @param name Le nom de la créature.
     * @returns la conclusion d'un pacte noué.
     */
    static reussite(name) {
        return "réussit à nouer un pacte avec " + name;
    }

    /**
     * @param name Le nom de la créature.
     * @returns la conclusion d'un pacte manqué.
     */
    static echec(name) {
        return "invoque " + name + " mais échoue à nouer un pacte, occasionnant des dommages magiques";
    }

    /**
     * @Override
     */
    sentenceOf(result) {
        return AbstractFeature.winner(this.result, result) === Constants.ACTION
            ? Pacte.reussite(this.item.name)
            : Pacte.echec(this.item.name);
    }

}