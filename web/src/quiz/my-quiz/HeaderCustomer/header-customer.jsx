import { useState } from "react";
import Logo from "../../../components/Logo/logo";

import styles from "./header-customer.module.scss";
import { useAuth } from "../../../context/auth/useAuth";
import DialogCustomer from "../DialogCustomer/dialog-customer";

function HeaderCustomer() {
  const [isProfileVisible, setIsProfileVisible] = useState(false);
  const { profile } = useAuth();

  function showDialog() {
    setIsProfileVisible(true);
  }

  function closeDialog() {
    setIsProfileVisible(false);
  }

  return (
    <section className={styles["header-customer"]}>
      <a href="/" className={styles["logo"]}>
        <Logo />
        <div className={styles["packets"]}>
          <GetPackets profile={profile} />
        </div>
      </a>

      {/* <img
        width={45}
        height={45}
        className={styles["message"]}
        src="/assets/bell.svg"
        alt="Nachrichten"
      /> */}

      <button onClick={showDialog}>
        <img
          width={40}
          height={40}
          className={`${styles["profile-img"]} avatar`}
          src={profile?.image || "/assets/profile.svg"}
          alt="Profile"
        />
      </button>

      <div
        className={`hide-container ${isProfileVisible ? "show-container" : ""}`}
        onClick={closeDialog}
      >
        <DialogCustomer
          isProfileVisible={isProfileVisible}
          setIsProfileVisible={setIsProfileVisible}
        />
      </div>
    </section>
  );
}

export default HeaderCustomer;

function GetPackets({ profile }) {
  if (!profile?.packets?.length) return null;
  if (profile?.packets.includes("pro")) {
    return <span className={styles["packet-pro"]}>pro</span>;
  } else if (profile?.packets.includes("premium")) {
    return <span className={styles["packet-premium"]}>premium</span>;
  }
}
