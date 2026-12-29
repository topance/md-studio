import type { Nullable } from '../../../types';
import type { ILinkedNode } from './linkedNode';

export class LinkedList<T extends ILinkedNode> {
    head: Nullable<T> = null;

    tail: Nullable<T> = null;

    length: number = 0;

    * iterator(curNode = this.head, length = this.length) {
        let count = 0;

        while (count < length && curNode) {
            yield curNode;
            count++;
            curNode = curNode.next as T;
        }
    }

    append(...nodes: T[]) {
        for (const node of nodes)
            this.insertBefore(node);
    }

    contains(node: T) {
        const it = this.iterator();
        let data = null;

        // eslint-disable-next-line no-cond-assign
        while ((data = it.next()).done !== true) {
            const { value } = data;
            if (value === node)
                return true;
        }

        return false;
    }

    insertBefore(node: T, refNode: T | null = null) {
        if (!node)
            return;
        node.next = refNode;
        if (refNode !== null) {
            node.prev = refNode.prev;
            if (refNode.prev != null)
                refNode.prev.next = node;

            refNode.prev = node;
            if (this.head === refNode)
                this.head = node;
        }
        else if (this.tail != null) {
            this.tail.next = node;
            node.prev = this.tail;
            this.tail = node;
        }
        else {
            node.prev = null;
            this.head = this.tail = node;
        }
        this.length += 1;
    }

    offset(node: T) {
        let cur = this.head;
        let idx = 0;
        while (cur) {
            if (cur === node)
                return idx;
            cur = cur.next as Nullable<T>;
            idx++;
        }
        return -1;
    }

    clear() {
        let cur = this.head;
        while (cur) {
            const next = cur.next as Nullable<T>;
            cur.prev = null;
            cur.next = null;
            cur = next;
        }
        this.head = null;
        this.tail = null;
        this.length = 0;
    }

    remove(node: T) {
        if (!this.contains(node))
            return;
        if (node.prev)
            node.prev.next = node.next;

        if (node.next)
            node.next.prev = node.prev;

        if (this.head === node)
            this.head = node.next as T;

        if (this.tail === node)
            this.tail = node.prev as T;

        this.length -= 1;
    }

    find(index: number) {
        if (index < 0 || index >= this.length)
            return null;

        let cur = this.head;
        let i = 0;
        while (cur && i < index) {
            cur = cur.next as Nullable<T>;
            i++;
        }
        return cur;
    }

    forEach(callback: (cur: T, i: number) => void) {
        // Snapshot next before invoking callback so removals during iteration stay safe.
        let cur = this.head;
        let i = 0;
        while (cur) {
            const next = cur.next as Nullable<T>;
            callback(cur, i++);
            cur = next;
        }
    }

    forEachAt(
        index: number,
        length: number = this.length,
        callback: (cur: T, i: number) => void,
    ) {
        const curNode = this.find(index);

        return [...this.iterator(curNode, length)].forEach((node, i) => {
            callback(node, i + index);
        });
    }

    map<M>(callback: (cur: T, i: number) => M): M[] {
        return this.reduce((acc: M[], node: T, i: number) => {
            return [...acc, callback(node, i)];
        }, []);
    }

    reduce<M>(callback: (memo: M, cur: T, i: number) => M, memo: M): M {
        return [...this.iterator()].reduce(callback, memo);
    }
}
