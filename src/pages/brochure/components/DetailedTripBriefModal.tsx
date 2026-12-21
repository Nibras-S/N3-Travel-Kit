import { useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Group,
  Modal,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import { ClipboardList, Info } from "lucide-react";

export interface DetailedTripBrief {
  packageName: string;
  startingPoint: string;
  destinations: string;
  startDate: string;
  days: string;
  nights: string;
  adults: string;
  children: string;
  childrenAges: string;
  travelerProfile: string;
  tripPurpose: string;
  budget: string;
  hotelPreference: string;
  transportation: string;
  interests: string;
  specialRequirements: string;
}

const EMPTY_BRIEF: DetailedTripBrief = {
  packageName: "",
  startingPoint: "",
  destinations: "",
  startDate: "",
  days: "",
  nights: "",
  adults: "2",
  children: "0",
  childrenAges: "",
  travelerProfile: "",
  tripPurpose: "",
  budget: "",
  hotelPreference: "",
  transportation: "",
  interests: "",
  specialRequirements: "",
};

interface DetailedTripBriefModalProps {
  opened: boolean;
  replacingExistingBrochure: boolean;
  onClose: () => void;
  onCreate: (brief: DetailedTripBrief) => void;
}

export const DetailedTripBriefModal = ({
  opened,
  replacingExistingBrochure,
  onClose,
  onCreate,
}: DetailedTripBriefModalProps) => {
  const [brief, setBrief] = useState<DetailedTripBrief>(EMPTY_BRIEF);
  const set = (field: keyof DetailedTripBrief, value: string) =>
    setBrief((current) => ({ ...current, [field]: value }));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onCreate(brief);
    setBrief(EMPTY_BRIEF);
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="xs">
          <ClipboardList size={17} />
          <Text fw={600} size="sm" c="#0f172a">
            Detailed trip brief
          </Text>
        </Group>
      }
      centered
      size="xl"
      padding="lg"
      radius="md"
      styles={{ body: { maxHeight: "75vh", overflowY: "auto" } }}
    >
      <form onSubmit={submit}>
        <Stack gap="md">
          <Text size="xs" c="dimmed" lh={1.6}>
            Add the details you know. The assistant will use them to shape a
            tailored tour itinerary and brochure.
          </Text>

          {replacingExistingBrochure && (
            <Alert icon={<Info size={16} />} color="blue" variant="light">
              Creating this brief starts a new brochure and replaces the current
              preview.
            </Alert>
          )}

          <div>
            <Text size="xs" fw={600} c="#334155" mb={8}>
              Trip basics
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
              <TextInput
                label="Package title"
                placeholder="e.g. Kerala Backwaters & Hills"
                value={brief.packageName}
                onChange={(event) => set("packageName", event.currentTarget.value)}
              />
              <TextInput
                label="Starting city / region"
                placeholder="e.g. Kochi"
                value={brief.startingPoint}
                onChange={(event) => set("startingPoint", event.currentTarget.value)}
              />
              <TextInput
                label="Destination route"
                placeholder="e.g. Kochi, Munnar, Alleppey"
                value={brief.destinations}
                onChange={(event) => set("destinations", event.currentTarget.value)}
                required
                withAsterisk
              />
              <TextInput
                label="Preferred start date"
                type="date"
                value={brief.startDate}
                onChange={(event) => set("startDate", event.currentTarget.value)}
              />
              <TextInput
                label="Days"
                type="number"
                min={2}
                max={30}
                placeholder="e.g. 6"
                value={brief.days}
                onChange={(event) => set("days", event.currentTarget.value)}
                required
                withAsterisk
              />
              <TextInput
                label="Nights"
                type="number"
                min={1}
                max={29}
                placeholder="e.g. 5"
                value={brief.nights}
                onChange={(event) => set("nights", event.currentTarget.value)}
              />
            </SimpleGrid>
          </div>

          <div>
            <Text size="xs" fw={600} c="#334155" mb={8}>
              Travelers and preferences
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
              <TextInput
                label="Adults"
                type="number"
                min={1}
                value={brief.adults}
                onChange={(event) => set("adults", event.currentTarget.value)}
              />
              <TextInput
                label="Children"
                type="number"
                min={0}
                value={brief.children}
                onChange={(event) => set("children", event.currentTarget.value)}
              />
              <TextInput
                label="Children's ages"
                placeholder="e.g. 5 and 9"
                value={brief.childrenAges}
                onChange={(event) => set("childrenAges", event.currentTarget.value)}
              />
              <TextInput
                label="Traveler profile / style"
                placeholder="Family, couple, honeymoon, group..."
                value={brief.travelerProfile}
                onChange={(event) => set("travelerProfile", event.currentTarget.value)}
              />
              <TextInput
                label="Trip purpose"
                placeholder="Celebration, culture, nature, relaxation..."
                value={brief.tripPurpose}
                onChange={(event) => set("tripPurpose", event.currentTarget.value)}
              />
              <TextInput
                label="Preferred hotel / stay"
                placeholder="3-star, boutique, resort, flexible..."
                value={brief.hotelPreference}
                onChange={(event) => set("hotelPreference", event.currentTarget.value)}
              />
              <TextInput
                label="Transportation preference"
                placeholder="Private car, shared coach, rail..."
                value={brief.transportation}
                onChange={(event) => set("transportation", event.currentTarget.value)}
              />
              <TextInput
                label="Planning budget (private)"
                description="Planning context only; not intended for brochure copy."
                placeholder="Optional range and currency"
                value={brief.budget}
                onChange={(event) => set("budget", event.currentTarget.value)}
              />
              <Textarea
                label="Interests and must-see experiences"
                placeholder="Food, heritage, beaches, wildlife..."
                minRows={2}
                autosize
                value={brief.interests}
                onChange={(event) => set("interests", event.currentTarget.value)}
              />
              <Textarea
                label="Special requirements"
                description="Pace, accessibility, dietary needs, or other notes"
                minRows={2}
                autosize
                value={brief.specialRequirements}
                onChange={(event) => set("specialRequirements", event.currentTarget.value)}
              />
            </SimpleGrid>
          </div>

          <Group justify="flex-end" mt="xs">
            <Button variant="default" onClick={onClose} type="button">
              Back to chat
            </Button>
            <Button type="submit" leftSection={<ClipboardList size={15} />}>
              Create brochure
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
};
