import { Constants } from "./constants.js";

export class NephilimChat {

    /**
     * Constructor.
     * @param actor The emiter of the chat message.
     */
    constructor(actor) {
        this.actor = actor;
        this.chat = null;
        this.content = null;
        this.template = null;
        this.data = null;
        this.flags = null;
        this.roll = null;
    }

    /**
     * Sets the specified template used to create the message content.
     * @param template The path of the file template to set.
     * @returns the instance.
     */
    withTemplate(template) {
        this.template = template;
        return this;
    }

    /**
     * Sets the specified data used to create the message content.
     * @param data The data of the file template to set.
     * @returns the instance.
     */
    withData(data) {
        this.data = data;
        return this;
    }

    /**
     * Sets the flags parameter.
     * @param flags The flags parameter to set.
     * @returns the instance.
     */
    withFlags(flags) {
        this.flags = flags;
        return this;
    }

    /**
     * Indicates if the chat is a roll.
     * @param roll The roll.
     * @returns the instance.
     */
    withRoll(roll) {
        this.roll = roll;
        return this;
    }

    /**
     * Creates the chat message.
     * @return this instance.
     */
    async create() {

        // Retrieve the message content
        if (!this.content && this.template && this.data) {
            this.content = await this._createContent();
        }

        // Exit if message content can't be created
        if (!this.content) {
            return null;
        }

        // Create the chat data
        const data = {
            user: game.user.id,
            speaker: {
                actor: this.actor.id,
                alias: this.actor.name,
                scene: null,
                token: null,
            },
            content: this.content
        }

        // Set the roll parameter if necessary
        if (this.roll) {
            data.rolls = [];
            data.rolls.push(this.roll);
        }

        // Set the flags parameter if necessary
        if (this.flags) {
            data.flags = this.flags;
        }

        // Applique le mode de message choisi par le joueur. En v14, les modes sont
        // public, gm, blind, self et ic : les anciens noms gmroll, blindroll et
        // selfroll ne correspondent plus, et tous les messages partaient en public.
        //
        // Un message qui porte un jet opposé doit rester visible des clients qui
        // y répondent : le hook renderChatMessageHTML ne se déclenche que chez
        // ceux qui voient le message. En mode privé, aveugle ou pour soi, il est
        // donc chuchoté au MJ, à l'émetteur et aux propriétaires de la cible.
        const mode = game.settings.get('core', 'messageMode');
        const opposed = this.flags?.[game.system.id]?.[Constants.OPPOSED];
        if (opposed != null && ['gm', 'blind', 'self'].includes(mode)) {
            data.whisper = NephilimChat.destinatairesOpposes(opposed);
            ChatMessage.applyMode(data, 'gm');
        } else {
            ChatMessage.applyMode(data, mode);
        }

        // Create the chat
        this.chat = await ChatMessage.create(data);
        return this;

    }

    /**
     * Create the message content from the registered template.
     * @returns the message content or null if an error occurs.
     */
    async _createContent() {

        // Update the data to provide to the template
        const data = foundry.utils.duplicate(this.data);
        data.owner = this.actor.id;

        // Call the template renderer.
        return await foundry.applications.handlebars.renderTemplate(this.template, data);

    }

    /**
     * Destinataires d'un message de jet opposé envoyé en mode privé.
     * @param opposed Le drapeau opposed du message (actor, token, purpose, result).
     * @returns les identifiants des MJ, de l'émetteur et, pour une attaque
     * ciblée, des joueurs propriétaires de la cible.
     */
    static destinatairesOpposes(opposed) {
        const ids = new Set([game.user.id]);
        for (const user of game.users) {
            if (user.isGM) ids.add(user.id);
        }
        const target = opposed?.purpose?.type === 'combat' ? opposed?.purpose?.target : null;
        if (target != null) {
            // La cible est cherchée dans toutes les scènes, pas seulement celle affichée.
            const actor = game.scenes?.find(s => s.tokens.has(target))?.tokens.get(target)?.actor;
            if (actor != null) {
                for (const user of game.users) {
                    if (actor.testUserPermission(user, 'OWNER')) ids.add(user.id);
                }
            }
        }
        return [...ids];
    }

    /**
     * Handle the socket message.
     * @param sockmsg 
     * @returns 
     */
    static async onSocketMessage(socketMessage) {
        // Même raison que dans Health.onSocketMessage : le message est livré à
        // tous les clients, seul le MJ primaire doit y répondre.
        if (game.user !== game.users.activeGM) return;
        switch (socketMessage.msg) {
          case Constants.MSG_UNSET_CHAT_MESSAGE:
            await NephilimChat.unsetFlags(socketMessage.data.id);
            break;
        }
    }

    static async unsetFlags(id) {
        if (game.user.isGM === true) {
            await game.messages.get(id)?.unsetFlag(game.system.id, Constants.OPPOSED);
        } else {
            game.socket.emit(Constants.SYSTEM_SOCKET_ID, {
                msg: Constants.MSG_UNSET_CHAT_MESSAGE,
                data: {
                    id: id
                }
            });
        }
    }

}