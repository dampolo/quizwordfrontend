import { useEffect, useState } from "react";

export default function TestComponent() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    console.log("The count is: ", count);

    return () => {
        console.log("We are finished");
        
    }
    
  }, [count])

  return (
    <div>
      <button onClick={() =>setCount(count + 1) } type="button">
        Increment
      </button>

      <span>{count}</span>
      <button onClick={() =>setCount(count - 1) } type="button">
        Decrement
      </button>
    </div>
  );
}
