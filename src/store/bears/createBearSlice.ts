// import type {StateCreator} from "zustand/index";
// import {assign} from "radash";
//
// export type TBearStore = {
//     bears: number;
//     updateBears: (payload: RecursivePartial<{ bears: number}>) => void;
// }
// const initialBearStoreState  = {
//     bears: 0,
// };
//
// export const createBearStore: StateCreator<TBearStore> = (set) => ({
//     ...initialBearStoreState,
//     updateBears: (payload) => set((state) => assign(state, payload)),
// });
