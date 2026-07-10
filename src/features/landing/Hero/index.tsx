import Container from "@/components/ui/container";
import Actions from "./Actions";
import Description from "./Description";
import Image from "./Image";
import Title from "./Title";

export default function Hero() {
  return (
    <section>
      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <div>
            <Title />
            <Description />
            <Actions />
          </div>
          <div>
            <Image />
          </div>
        </div>
      </Container>
    </section>
  );
}
