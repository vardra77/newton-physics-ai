import { getData, getCollection, updateData } from './store';
import { Timestamp } from 'firebase/firestore'

export type Quata = {
    name: string,
    locked: boolean
    date: Date
}
export type QuotaData = {
    id: string,
    tokens: number,
    max: number,
    date: Timestamp
}

export function CreateQuota(type: string) : Omit<QuotaData, "id"> {
    const max: number = type == "gen" ? import.meta.env.VITE_MAX_GEN : import.meta.env.VITE_MAX_MSG;
    return {
        tokens: max,
        max: max,
        date: Timestamp.fromDate(new Date())
    }
}

export function Compare(value: Date): boolean {
    const today: Date = new Date();
    today.setHours(0, 0, 0, 0);

    value.setHours(0, 0, 0, 0);

    if (today.toISOString().substring(0, 10) === value.toISOString().substring(0, 10)) {
        return true;
    } else {
        return false;
    }
}

export function GetMessage(date: Date) {
    const next = new Date()
    next.setHours(24, 0, 0, 0);

    var interval = next.getTime() - date.getTime();
    interval = Math.round(interval / (1000 * 60 * 60));

    const mod = interval > 1 ? "hours" : "hour";
    return `You have reached your daily limit. Try again in ${interval} ${mod}`;
}
export function Reached(data: QuotaData): boolean {
    const date = data?.date.toDate();
    const isToday = Compare(date);
    if (isToday && data?.tokens == 0) {
        return true;
    }
    return false;
}

export async function GetQuotaList(userId: string): Promise<[Quata[], any]> {
    try {
        const docs = await getCollection(`Users/${userId}/quota`)
        const list: Quata[] = [];
        docs?.map((data: QuotaData) => {
            var reached = Reached(data);
            list.push(
                {
                    name: data.id,
                    locked: reached,
                    date: data?.date.toDate()
                }
            )
        })
        return [list, docs];
    } catch (e) {
        console.error(e);
        throw e;
    }
}

export async function QuotaReached(userId: string, type: string): Promise<[boolean, QuotaData | null | undefined]> {
    try {
        const doc = await getData(
            `Users/${userId}/quota`,
            type
        );
        const data = doc?.data() as QuotaData | undefined;
        console.log(data);
        if(!data) return [false, null];

        const isToday = Compare(data?.date.toDate());

        if (isToday && data?.tokens == 0) {
            return [true, data];
        }
        return [false, null];
    } catch (e) {
        console.error(e);
        throw e;
    }
}

export async function UseToken(userId: string, type: string): Promise<[boolean, QuotaData | null | undefined]> {
    const path = `Users/${userId}/quota`
    try {
        const doc = await getData(
            path,
            type
        );
        const data = doc?.data() as  QuotaData | undefined;
        if(!data) return [false, null] as const;

        const tokens = data?.tokens;
        const max = data?.max;

        const isToday = Compare(data?.date.toDate());

        const toUpdate: any = {}
        if (!isToday && tokens <= max) {
            toUpdate["tokens"] = (max - 1);

            toUpdate["date"] = Timestamp.fromDate(new Date());
        } else if (isToday && tokens > 0) {
            var newAmount = (tokens - 1);
            if (newAmount < 0) { newAmount = 0; }

            toUpdate["tokens"] = newAmount;
        } else {
            console.log("Could not use token!");
            return [false, null] as const;
        }

        await updateData(
            toUpdate,
            path,
            type
        );

        const updated = {...data, ...toUpdate}
        return [true, updated] as const;

    } catch (e) {
        console.error(e);
        throw e;
    }
}