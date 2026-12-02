import { KIcon } from "@/components/kubai/icon";

// The app's icon set: Kubai line icons (components/kubai), each with its own hover motion.
// Names stay stable so screens import what they mean, not which glyph draws it.
type P = { size?: number };

export const DashboardIcon = ({ size }: P) => <KIcon name="dashboard" size={size} />;
export const MapIcon = ({ size }: P) => <KIcon name="map" size={size} />;
export const PlotIcon = ({ size }: P) => <KIcon name="plot" size={size} />;
export const ReviewIcon = ({ size }: P) => <KIcon name="review" size={size} />;
export const FarmersIcon = ({ size }: P) => <KIcon name="farmers" size={size} />;
export const LotIcon = ({ size }: P) => <KIcon name="lot" size={size} />;
export const DeliveryIcon = ({ size }: P) => <KIcon name="delivery" size={size} />;
export const ConsentIcon = ({ size }: P) => <KIcon name="consent" size={size} />;
export const MessageIcon = ({ size }: P) => <KIcon name="message" size={size} />;
export const LogoutIcon = ({ size }: P) => <KIcon name="logout" size={size} />;
export const ArrowRightIcon = ({ size }: P) => <KIcon name="arrow-right" size={size} />;
export const ArrowLeftIcon = ({ size }: P) => <KIcon name="arrow-left" size={size} />;
export const CheckIcon = ({ size }: P) => <KIcon name="check" size={size} />;
export const PlusIcon = ({ size }: P) => <KIcon name="plus" size={size} />;
