import { getData, updateData } from './store';
import { Timestamp } from 'firebase/firestore'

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

export async function QuotaReached(userId: string, type: string): Promise<[boolean, any]> {
    try {
        const doc = await getData(
            `Users/${userId}/quota`,
            type
        );
        const data = doc?.data();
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

export async function UseToken(userId: string, type: string) {
    const path = `Users/${userId}/quota`
    try {
        const doc = await getData(
            path,
            type
        );
        const data = doc?.data();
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
            return [false] as const;
        }

        await updateData(
            toUpdate,
            path,
            type
        );

        return [true, data] as const;

    } catch (e) {
        console.error(e);
        throw e;
    }
}