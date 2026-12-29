import type { IEvent, IListeners, Listener, TEventArgs, TEventListener } from './types';

// TODO: @Jocs use the same name function in utils.
function* uniqueIdGenerator() {
    let id = 0;

    while (true)
        yield id++;
}
const PREFIX = 'event-';
const idIterator = uniqueIdGenerator();

class EventCenter {
    public events: IEvent[] = [];
    public listeners: IListeners = {};
    private _eventById = new Map<string, IEvent>();
    private _eventsByTarget = new WeakMap<EventTarget, Map<string, IEvent[]>>();

    private get _eventId() {
        return `${PREFIX}${idIterator.next().value}`;
    }

    /**
     * [attachDOMEvent] bind event listener to target, and return a unique ID,
     * this ID
     */
    attachDOMEvent(
        target: HTMLElement | Document,
        event: string,
        listener: EventListener,
        capture?: boolean | AddEventListenerOptions,
    ): string {
        if (this._checkHasBind(target, event, listener, capture))
            return '';

        const eventId = this._eventId;
        target.addEventListener(event, listener, capture);
        const record: IEvent = {
            eventId,
            target,
            event,
            listener,
            capture,
        };
        this.events.push(record);
        this._eventById.set(eventId, record);
        let byEvent = this._eventsByTarget.get(target);
        if (!byEvent) {
            byEvent = new Map();
            this._eventsByTarget.set(target, byEvent);
        }
        let list = byEvent.get(event);
        if (!list) {
            list = [];
            byEvent.set(event, list);
        }
        list.push(record);

        return eventId;
    }

    /**
     * [detachDOMEvent removeEventListener]
     * @param  {[type]} eventId [unique eventId]
     */
    detachDOMEvent(eventId: string) {
        if (!eventId)
            return false;

        const removeEvent = this._eventById.get(eventId);
        if (removeEvent) {
            const { target, event, listener, capture } = removeEvent;
            target.removeEventListener(event, listener, capture);
            this._eventById.delete(eventId);
            const byEvent = this._eventsByTarget.get(target);
            const list = byEvent?.get(event);
            if (list) {
                const idx = list.indexOf(removeEvent);
                if (idx !== -1)
                    list.splice(idx, 1);
                if (list.length === 0)
                    byEvent!.delete(event);
            }
            const index = this.events.indexOf(removeEvent);
            if (index !== -1)
                this.events.splice(index, 1);
        }
    }

    /**
     * [detachAllDomEvents remove all the DOM events handler]
     */
    detachAllDomEvents() {
        for (const removedEvent of this.events) {
            const { target, event, listener, capture } = removedEvent;
            target.removeEventListener(event, listener, capture);
        }

        this.events = [];
        this._eventById.clear();
        this._eventsByTarget = new WeakMap();
    }

    /**
     * inner method for on and once
     */
    subscribe<K extends string>(event: K, listener: TEventListener<K>, once = false) {
        const listeners = this.listeners[event];
        const handler = { listener, once };
        if (listeners && Array.isArray(listeners))
            listeners.push(handler);
        else
            this.listeners[event] = [handler];
    }

    /**
     * [on] on custom event
     */
    on<K extends string>(event: K, listener: TEventListener<K>) {
        this.subscribe(event, listener);
    }

    /**
     * [off] off custom event
     */
    off(event: string, listener: Listener) {
        const listeners = this.listeners[event];
        if (
            Array.isArray(listeners)
            && listeners.some(l => l.listener === listener)
        ) {
            const index = listeners.findIndex(l => l.listener === listener);
            listeners.splice(index, 1);
        }
    }

    /**
     * [once] subscribe event and listen once
     */
    once<K extends string>(event: K, listener: TEventListener<K>) {
        this.subscribe(event, listener, true);
    }

    /**
     * emit custom event
     */
    emit<K extends string>(event: K, ...data: TEventArgs<K>) {
        const eventListener = this.listeners[event];

        if (eventListener && Array.isArray(eventListener)) {
            // Snapshot before iterating: a once-listener removes itself via
            // off() during emit, which mutates the same array and causes
            // forEach to skip the adjacent element. Iterate a copy instead.
            eventListener.slice().forEach(({ listener, once }) => {
                listener(...data);
                if (once)
                    this.off(event, listener);
            });
        }
    }

    /**
     * Remove all pub/sub subscriptions. Called from muya.destroy() to
     * release listener closures so the host page can GC the Muya instance.
     */
    unsubscribeAll() {
        this.listeners = {};
    }

    // Determine whether the event has been bind
    private _checkHasBind(
        cTarget: HTMLElement | Document,
        cEvent: string,
        cListener: EventListenerOrEventListenerObject,
        cCapture?: boolean | AddEventListenerOptions,
    ) {
        const list = this._eventsByTarget.get(cTarget)?.get(cEvent);
        if (!list)
            return false;
        for (let i = 0; i < list.length; i++) {
            const entry = list[i]!;
            if (entry.listener === cListener && entry.capture === cCapture)
                return true;
        }
        return false;
    }
}

export default EventCenter;
