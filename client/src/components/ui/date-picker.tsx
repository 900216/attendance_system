import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CalendarIcon, Clock } from "lucide-react";
import { format } from "date-fns";
import { zhCN } from "date-fns/locale";
import { useState } from "react";

interface DatePickerProps {
  value?: Date;
  onChange?: (date: Date | undefined) => void;
  placeholder?: string;
  showTime?: boolean;
  disabled?: boolean;
  className?: string;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "選擇日期",
  showTime = false,
  disabled = false,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<Date | undefined>(value);

  const handleDateSelect = (newDate: Date | undefined) => {
    setDate(newDate);
    if (newDate && !showTime) {
      onChange?.(newDate);
      setOpen(false);
    } else if (newDate) {
      onChange?.(newDate);
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const [hours, minutes] = e.target.value.split(":");
    const newDate = date ? new Date(date) : new Date();
    newDate.setHours(parseInt(hours));
    newDate.setMinutes(parseInt(minutes));
    setDate(newDate);
    onChange?.(newDate);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={`w-full justify-start text-left font-normal ${
            !date && "text-muted-foreground"
          } ${className}`}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {date ? (
            showTime
              ? format(date, "PPP HH:mm", { locale: zhCN })
              : format(date, "PPP", { locale: zhCN })
          ) : (
            <span>{placeholder}</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="p-3 space-y-3">
          <Calendar
            mode="single"
            selected={date}
            onSelect={handleDateSelect}
            disabled={disabled}
          />
          {showTime && (
            <div className="border-t pt-3 space-y-2">
              <Label className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                時間
              </Label>
              <div className="flex gap-2">
                <Input
                  type="time"
                  value={date ? format(date, "HH:mm") : "00:00"}
                  onChange={handleTimeChange}
                  disabled={disabled}
                  className="flex-1"
                />
              </div>
            </div>
          )}
          {date && (
            <p className="text-xs text-muted-foreground">
              已選擇：{" "}
              {showTime
                ? format(date, "yyyy/MM/dd HH:mm", { locale: zhCN })
                : format(date, "yyyy/MM/dd", { locale: zhCN })}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
