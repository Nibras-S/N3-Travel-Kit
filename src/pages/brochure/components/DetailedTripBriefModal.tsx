import { useState, type FormEvent } from "react";
import {
  ActionIcon,
  Alert,
  Button,
  Group,
  Modal,
  Paper,
  Select,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import {
  ArrowDown,
  ArrowUp,
  ClipboardList,
  Info,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useSpeechTranscription, VoiceInputButton } from "./VoiceInputButton";
import countryDataRaw from "../data/countries.json?raw";

interface CountryRecord {
  code: string;
  name: string;
}

export interface BriefDestinationGroup {
  id: string;
  countryCode: string;
  countryName: string;
  destinations: string[];
}

export interface DetailedTripBrief {
  packageName: string;
  tripType: "single-country" | "multi-country";
  startingCountryCode: string;
  startingCountryName: string;
  startingPoint: string;
  destinationGroups: BriefDestinationGroup[];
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

const rawCountries = JSON.parse(countryDataRaw) as CountryRecord[];
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const COUNTRY_OPTIONS = rawCountries
  .map((country) => ({
    value: country.code,
    label: regionNames.of(country.code) || country.name,
  }))
  .sort((a, b) => a.label.localeCompare(b.label));

let nextDestinationGroupId = 0;
const createEmptyDestinationGroup = (): BriefDestinationGroup => ({
  id: `destination-country-${++nextDestinationGroupId}`,
  countryCode: "",
  countryName: "",
  destinations: [],
});

const validIntegerRange = (value: string, minimum: number, maximum = Number.MAX_SAFE_INTEGER) => {
  const number = Number(value);
  return value.trim() !== "" && Number.isInteger(number) && number >= minimum && number <= maximum;
};

const daysValidValue = (value: string) => validIntegerRange(value, 2, 30);
const appendTranscript = (current: string, transcript: string) =>
  current.trim() ? `${current.trim()} ${transcript}` : transcript;

type VoiceBriefField =
  | "packageName"
  | "startingPoint"
  | "childrenAges"
  | "travelerProfile"
  | "tripPurpose"
  | "hotelPreference"
  | "transportation"
  | "budget"
  | "interests"
  | "specialRequirements";

const createEmptyBrief = (): DetailedTripBrief => ({
  packageName: "",
  tripType: "single-country",
  startingCountryCode: "",
  startingCountryName: "",
  startingPoint: "",
  destinationGroups: [createEmptyDestinationGroup()],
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
});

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
  const [brief, setBrief] = useState<DetailedTripBrief>(createEmptyBrief);
  const [destinationDrafts, setDestinationDrafts] = useState<Record<string, string>>({});
  const [showErrors, setShowErrors] = useState(false);
  const speech = useSpeechTranscription();
  const set = (field: keyof Omit<DetailedTripBrief, "destinationGroups">, value: string) =>
    setBrief((current) => ({ ...current, [field]: value }));
  const voiceButton = (fieldId: string, label: string, onTranscript: (text: string) => void) => (
    <VoiceInputButton
      label={label}
      listening={speech.activeField === fieldId}
      supported={speech.supported}
      error={speech.error?.fieldId === fieldId ? speech.error.message : undefined}
      onClick={() => speech.toggle(fieldId, onTranscript)}
    />
  );
  const briefVoiceButton = (field: VoiceBriefField, label: string) =>
    voiceButton(field, label, (transcript) => {
      setBrief((current) => ({
        ...current,
        [field]: appendTranscript(current[field], transcript),
      }));
    });

  const routeCoverageValid = brief.tripType === "single-country"
    ? brief.destinationGroups.length === 1
      && brief.destinationGroups[0].countryCode === brief.startingCountryCode
    : brief.destinationGroups.some(
      (group) => group.countryCode && group.countryCode !== brief.startingCountryCode,
    );

  const updateDestinationGroup = (
    id: string,
    update: Partial<BriefDestinationGroup>,
  ) => {
    setBrief((current) => ({
      ...current,
      destinationGroups: current.destinationGroups.map((group) =>
        group.id === id ? { ...group, ...update } : group,
      ),
    }));
  };

  const chooseStartingCountry = (countryCode: string | null) => {
    const countryName = COUNTRY_OPTIONS.find((country) => country.value === countryCode)?.label || "";
    setBrief((current) => {
      const firstGroup = current.destinationGroups[0];
      const followsStartingCountry = current.tripType === "single-country"
        && current.destinationGroups.length === 1
        && (!firstGroup.countryCode || firstGroup.countryCode === current.startingCountryCode);
      return {
        ...current,
        startingCountryCode: countryCode || "",
        startingCountryName: countryName,
        destinationGroups: followsStartingCountry
          ? current.destinationGroups.map((group, index) => index === 0
            ? { ...group, countryCode: countryCode || "", countryName }
            : group)
          : current.destinationGroups,
      };
    });
  };

  const changeTripType = (tripType: DetailedTripBrief["tripType"]) => {
    setBrief((current) => {
      if (current.tripType === tripType) return current;
      if (tripType === "multi-country") {
        const firstGroup = current.destinationGroups[0];
        const needsAnotherCountry = Boolean(
          current.startingCountryCode
          && current.destinationGroups.length === 1
          && firstGroup.countryCode === current.startingCountryCode,
        );
        return {
          ...current,
          tripType,
          destinationGroups: needsAnotherCountry
            ? [...current.destinationGroups, createEmptyDestinationGroup()]
            : current.destinationGroups,
        };
      }

      const countryGroup = current.destinationGroups.find(
        (group) => group.countryCode === current.startingCountryCode,
      );
      return {
        ...current,
        tripType,
        destinationGroups: [{
          id: countryGroup?.id || createEmptyDestinationGroup().id,
          countryCode: current.startingCountryCode,
          countryName: current.startingCountryName,
          destinations: countryGroup?.destinations || [],
        }],
      };
    });
    setShowErrors(false);
  };

  const commitDestinationDraft = (group: BriefDestinationGroup) => {
    const draft = destinationDrafts[group.id] || "";
    const additions = draft
      .split(/[,;\n]|\s*→\s*/)
      .map((destination) => destination.trim())
      .filter(Boolean);
    if (!additions.length) return;

    const destinations = [...group.destinations];
    for (const destination of additions) {
      if (!destinations.some((current) => current.toLowerCase() === destination.toLowerCase())) {
        destinations.push(destination);
      }
    }
    updateDestinationGroup(group.id, { destinations });
    setDestinationDrafts((current) => ({ ...current, [group.id]: "" }));
  };

  const moveDestination = (group: BriefDestinationGroup, index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= group.destinations.length) return;
    const destinations = [...group.destinations];
    [destinations[index], destinations[nextIndex]] = [destinations[nextIndex], destinations[index]];
    updateDestinationGroup(group.id, { destinations });
  };

  const moveCountry = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= brief.destinationGroups.length) return;
    const destinationGroups = [...brief.destinationGroups];
    [destinationGroups[index], destinationGroups[nextIndex]] = [destinationGroups[nextIndex], destinationGroups[index]];
    setBrief((current) => ({ ...current, destinationGroups }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const daysValid = daysValidValue(brief.days);
    const nightsValid = !brief.nights || validIntegerRange(brief.nights, 1, 29);
    const adultsValid = validIntegerRange(brief.adults, 1);
    const childrenValid = validIntegerRange(brief.children, 0);
    const valid = Boolean(
      brief.startingCountryCode
      && brief.startingPoint.trim()
      && daysValid
      && nightsValid
      && adultsValid
      && childrenValid
      && routeCoverageValid
      && brief.destinationGroups.length
      && brief.destinationGroups.every((group) => group.countryCode && group.destinations.length),
    );
    if (!valid) {
      setShowErrors(true);
      return;
    }

    onCreate(brief);
    setBrief(createEmptyBrief());
    setDestinationDrafts({});
    setShowErrors(false);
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
      <form onSubmit={submit} noValidate>
        <Stack gap="md">
          <Text size="xs" c="dimmed" lh={1.6}>
            Add the details you know. The assistant will use them to shape a
            tailored tour itinerary and brochure.
          </Text>
          <Text size="xs" c="dimmed" lh={1.5}>
            Voice input uses your browser language and may send audio to its speech service for transcription.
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
                rightSection={briefVoiceButton("packageName", "package title")}
                rightSectionWidth={34}
                rightSectionPointerEvents="all"
              />
              <Select
                label="Starting country"
                placeholder="Search and select a country"
                description="Single-country trips stay here; multi-country trips add other countries below."
                data={COUNTRY_OPTIONS}
                value={brief.startingCountryCode || null}
                onChange={chooseStartingCountry}
                searchable
                clearable
                nothingFoundMessage="No country found"
                required
                withAsterisk
                error={showErrors && !brief.startingCountryCode ? "Choose a starting country" : undefined}
              />
              <TextInput
                label="Starting city / region"
                placeholder="e.g. Kochi"
                value={brief.startingPoint}
                onChange={(event) => set("startingPoint", event.currentTarget.value)}
                required
                withAsterisk
                error={showErrors && !brief.startingPoint.trim() ? "Enter a starting city or region" : undefined}
                rightSection={briefVoiceButton("startingPoint", "starting city or region")}
                rightSectionWidth={34}
                rightSectionPointerEvents="all"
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
                error={showErrors && !daysValidValue(brief.days) ? "Enter 2 to 30 days" : undefined}
              />
              <TextInput
                label="Nights"
                type="number"
                min={1}
                max={29}
                placeholder="e.g. 5"
                value={brief.nights}
                onChange={(event) => set("nights", event.currentTarget.value)}
                error={showErrors && brief.nights && !validIntegerRange(brief.nights, 1, 29) ? "Enter 1 to 29 nights" : undefined}
              />
            </SimpleGrid>
          </div>

          <div>
            <Group align="flex-end" justify="space-between" mb={8} gap="sm">
              <div>
                <Text size="xs" fw={600} c="#334155">
                  Destination route
                </Text>
                <Text size="xs" c="dimmed" mt={3}>
                  Choose each country and add stops in travel order.
                </Text>
              </div>
              {brief.tripType === "multi-country" && brief.destinationGroups.length < 10 && (
                <Button
                  type="button"
                  size="xs"
                  variant="light"
                  leftSection={<Plus size={13} />}
                  onClick={() => setBrief((current) => ({
                    ...current,
                    destinationGroups: [...current.destinationGroups, createEmptyDestinationGroup()],
                  }))}
                >
                  Add country
                </Button>
              )}
            </Group>

            <SegmentedControl
              fullWidth
              value={brief.tripType}
              onChange={(value) => changeTripType(value as DetailedTripBrief["tripType"])}
              data={[
                { label: "Single-country", value: "single-country" },
                { label: "Multi-country", value: "multi-country" },
              ]}
            />
            <Text size="xs" c="dimmed" mt={6} mb="sm">
              {brief.tripType === "single-country"
                ? "The destination country follows the selected starting country."
                : "The destination route must include at least one country beyond the starting country."}
            </Text>

            <Stack gap="sm">
              {brief.destinationGroups.map((group, index) => {
                const otherCountryCodes = brief.destinationGroups
                  .filter((other) => other.id !== group.id)
                  .map((other) => other.countryCode)
                  .filter(Boolean);
                const availableCountries = COUNTRY_OPTIONS.filter(
                  (country) => country.value === group.countryCode || !otherCountryCodes.includes(country.value),
                );

                return (
                  <Paper key={group.id} p="sm" withBorder radius="md">
                    <Group align="flex-end" gap="xs" wrap="nowrap">
                      <Select
                        style={{ flex: 1, minWidth: 0 }}
                        label={`Destination country ${index + 1}`}
                        placeholder="Search and select a country"
                        data={availableCountries}
                        value={group.countryCode || null}
                        disabled={brief.tripType === "single-country"}
                        onChange={(countryCode) => {
                          const countryName = COUNTRY_OPTIONS.find((country) => country.value === countryCode)?.label || "";
                          updateDestinationGroup(group.id, {
                            countryCode: countryCode || "",
                            countryName,
                            destinations: countryCode === group.countryCode ? group.destinations : [],
                          });
                        }}
                        searchable
                        clearable
                        nothingFoundMessage="No country found"
                        required
                        withAsterisk
                        error={showErrors && !group.countryCode ? "Choose a destination country" : undefined}
                      />
                      {brief.tripType === "multi-country" && brief.destinationGroups.length > 1 && (
                        <Group gap={2} mb={showErrors && !group.countryCode ? 24 : 0} wrap="nowrap">
                          <ActionIcon
                            type="button"
                            variant="subtle"
                            color="gray"
                            disabled={index === 0}
                            aria-label={`Move ${group.countryName || `country ${index + 1}`} earlier`}
                            onClick={() => moveCountry(index, -1)}
                          >
                            <ArrowUp size={15} />
                          </ActionIcon>
                          <ActionIcon
                            type="button"
                            variant="subtle"
                            color="gray"
                            disabled={index === brief.destinationGroups.length - 1}
                            aria-label={`Move ${group.countryName || `country ${index + 1}`} later`}
                            onClick={() => moveCountry(index, 1)}
                          >
                            <ArrowDown size={15} />
                          </ActionIcon>
                          <ActionIcon
                            type="button"
                            variant="subtle"
                            color="red"
                            aria-label={`Remove ${group.countryName || `country ${index + 1}`}`}
                            onClick={() => {
                              setBrief((current) => ({
                                ...current,
                                destinationGroups: current.destinationGroups.filter((item) => item.id !== group.id),
                              }));
                              setDestinationDrafts((current) => {
                                const next = { ...current };
                                delete next[group.id];
                                return next;
                              });
                            }}
                          >
                            <Trash2 size={14} />
                          </ActionIcon>
                        </Group>
                      )}
                    </Group>

                    {showErrors && !routeCoverageValid && index === 0 && (
                      <Text size="xs" c="red" mt={6}>
                        {brief.tripType === "single-country"
                          ? "The destination country must match the starting country."
                          : "Add at least one destination country beyond the starting country."}
                      </Text>
                    )}

                    <TextInput
                      mt="sm"
                      label={`Stops in ${group.countryName || "this country"} (in order)`}
                      placeholder="Type a city or stop, then press Enter or Add"
                      value={destinationDrafts[group.id] || ""}
                      onChange={(event) => setDestinationDrafts((current) => ({
                        ...current,
                        [group.id]: event.currentTarget.value,
                      }))}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === ",") {
                          event.preventDefault();
                          commitDestinationDraft(group);
                        }
                      }}
                      onBlur={() => commitDestinationDraft(group)}
                      rightSection={
                        <Group gap={2} wrap="nowrap">
                          {voiceButton(`route-${group.id}`, "destination stops", (transcript) => {
                            setDestinationDrafts((current) => ({
                              ...current,
                              [group.id]: appendTranscript(current[group.id] || "", transcript),
                            }));
                          })}
                          <Button
                            type="button"
                            size="compact-xs"
                            variant="subtle"
                            disabled={!(destinationDrafts[group.id] || "").trim()}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => commitDestinationDraft(group)}
                          >
                            Add
                          </Button>
                        </Group>
                      }
                      rightSectionWidth={82}
                      rightSectionPointerEvents="all"
                      error={showErrors && !group.destinations.length ? "Add at least one stop" : undefined}
                    />

                    {group.destinations.length > 0 && (
                      <Group gap={6} mt="xs" wrap="wrap">
                        {group.destinations.map((destination, destinationIndex) => (
                          <Group
                            key={`${group.id}-${destination.toLowerCase()}`}
                            gap={3}
                            wrap="nowrap"
                            style={{
                              maxWidth: "100%",
                              border: "1px solid #e2e8f0",
                              borderRadius: 8,
                              padding: "3px 5px 3px 8px",
                              background: "#f8fafc",
                            }}
                          >
                            <Text size="xs" c="#334155" style={{ maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {destinationIndex + 1}. {destination}
                            </Text>
                            <ActionIcon
                              type="button"
                              size="xs"
                              variant="subtle"
                              color="gray"
                              disabled={destinationIndex === 0}
                              aria-label={`Move ${destination} earlier`}
                              onClick={() => moveDestination(group, destinationIndex, -1)}
                            >
                              <ArrowUp size={11} />
                            </ActionIcon>
                            <ActionIcon
                              type="button"
                              size="xs"
                              variant="subtle"
                              color="gray"
                              disabled={destinationIndex === group.destinations.length - 1}
                              aria-label={`Move ${destination} later`}
                              onClick={() => moveDestination(group, destinationIndex, 1)}
                            >
                              <ArrowDown size={11} />
                            </ActionIcon>
                            <ActionIcon
                              type="button"
                              size="xs"
                              variant="subtle"
                              color="red"
                              aria-label={`Remove ${destination}`}
                              onClick={() => updateDestinationGroup(group.id, {
                                destinations: group.destinations.filter((_, currentIndex) => currentIndex !== destinationIndex),
                              })}
                            >
                              <X size={11} />
                            </ActionIcon>
                          </Group>
                        ))}
                      </Group>
                    )}
                  </Paper>
                );
              })}
            </Stack>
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
                error={showErrors && !validIntegerRange(brief.adults, 1) ? "Enter at least 1 adult" : undefined}
              />
              <TextInput
                label="Children"
                type="number"
                min={0}
                value={brief.children}
                onChange={(event) => set("children", event.currentTarget.value)}
                error={showErrors && !validIntegerRange(brief.children, 0) ? "Enter 0 or more children" : undefined}
              />
              <TextInput
                label="Children's ages"
                placeholder="e.g. 5 and 9"
                value={brief.childrenAges}
                onChange={(event) => set("childrenAges", event.currentTarget.value)}
                rightSection={briefVoiceButton("childrenAges", "children's ages")}
                rightSectionWidth={34}
                rightSectionPointerEvents="all"
              />
              <TextInput
                label="Traveler profile / style"
                placeholder="Family, couple, honeymoon, group..."
                value={brief.travelerProfile}
                onChange={(event) => set("travelerProfile", event.currentTarget.value)}
                rightSection={briefVoiceButton("travelerProfile", "traveler profile")}
                rightSectionWidth={34}
                rightSectionPointerEvents="all"
              />
              <TextInput
                label="Trip purpose"
                placeholder="Celebration, culture, nature, relaxation..."
                value={brief.tripPurpose}
                onChange={(event) => set("tripPurpose", event.currentTarget.value)}
                rightSection={briefVoiceButton("tripPurpose", "trip purpose")}
                rightSectionWidth={34}
                rightSectionPointerEvents="all"
              />
              <TextInput
                label="Preferred hotel / stay"
                placeholder="3-star, boutique, resort, flexible..."
                value={brief.hotelPreference}
                onChange={(event) => set("hotelPreference", event.currentTarget.value)}
                rightSection={briefVoiceButton("hotelPreference", "hotel preference")}
                rightSectionWidth={34}
                rightSectionPointerEvents="all"
              />
              <TextInput
                label="Transportation preference"
                placeholder="Private car, shared coach, rail..."
                value={brief.transportation}
                onChange={(event) => set("transportation", event.currentTarget.value)}
                rightSection={briefVoiceButton("transportation", "transportation preference")}
                rightSectionWidth={34}
                rightSectionPointerEvents="all"
              />
              <TextInput
                label="Planning budget (private)"
                description="Planning context only; not intended for brochure copy."
                placeholder="Optional range and currency"
                value={brief.budget}
                onChange={(event) => set("budget", event.currentTarget.value)}
                rightSection={briefVoiceButton("budget", "planning budget")}
                rightSectionWidth={34}
                rightSectionPointerEvents="all"
              />
              <Textarea
                label={(
                  <Group component="span" justify="space-between" gap="xs" w="100%">
                    <span>Interests and must-see experiences</span>
                    {briefVoiceButton("interests", "interests and must-see experiences")}
                  </Group>
                )}
                placeholder="Food, heritage, beaches, wildlife..."
                minRows={2}
                autosize
                value={brief.interests}
                onChange={(event) => set("interests", event.currentTarget.value)}
              />
              <Textarea
                label={(
                  <Group component="span" justify="space-between" gap="xs" w="100%">
                    <span>Special requirements</span>
                    {briefVoiceButton("specialRequirements", "special requirements")}
                  </Group>
                )}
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
